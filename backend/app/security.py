"""Security middleware: response headers, request size limit and per-IP rate limiting.

Pure ASGI (no extra dependencies). The rate limiter keeps counters in memory, so on
serverless hosts each instance counts separately. It softens abuse, it is not a
replacement for an edge or WAF limit.
"""

from __future__ import annotations

import json
import time
from collections import deque

from starlette.types import ASGIApp, Message, Receive, Scope, Send

SECURITY_HEADERS: list[tuple[bytes, bytes]] = [
    (b"x-content-type-options", b"nosniff"),
    (b"x-frame-options", b"SAMEORIGIN"),
    (b"referrer-policy", b"strict-origin-when-cross-origin"),
    (b"permissions-policy", b"camera=(), microphone=(), payment=(), usb=()"),
    (b"cross-origin-opener-policy", b"same-origin"),
]

MAX_TRACKED_CLIENTS = 10_000


async def _send_json(send: Send, status: int, body: dict, extra: list[tuple[bytes, bytes]] | None = None) -> None:
    payload = json.dumps(body).encode()
    headers = [(b"content-type", b"application/json"), (b"content-length", str(len(payload)).encode())]
    headers += SECURITY_HEADERS + (extra or [])
    await send({"type": "http.response.start", "status": status, "headers": headers})
    await send({"type": "http.response.body", "body": payload})


class SecurityHeadersMiddleware:
    """Adds baseline security headers to every HTTP response."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_wrapper(message: Message) -> None:
            if message["type"] == "http.response.start":
                existing = {k.lower() for k, _ in message.get("headers", [])}
                headers = list(message.get("headers", []))
                headers += [(k, v) for k, v in SECURITY_HEADERS if k not in existing]
                message["headers"] = headers
            await send(message)

        await self.app(scope, receive, send_wrapper)


class BodySizeLimitMiddleware:
    """Rejects requests whose declared Content-Length exceeds `max_bytes` (413)."""

    def __init__(self, app: ASGIApp, max_bytes: int = 64 * 1024) -> None:
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http":
            raw = dict(scope["headers"]).get(b"content-length")
            if raw is not None:
                try:
                    too_big = int(raw) > self.max_bytes
                except ValueError:
                    too_big = True
                if too_big:
                    await _send_json(send, 413, {"detail": "Request body too large"})
                    return
        await self.app(scope, receive, send)


class RateLimitMiddleware:
    """Sliding-window limiter per client IP for paths under /api.

    `strict_paths` maps a path prefix to its own (lower) per-window limit, used for
    endpoints that spend paid upstream credits.
    """

    def __init__(
        self,
        app: ASGIApp,
        limit: int = 120,
        window_s: float = 60.0,
        strict_paths: dict[str, int] | None = None,
        trust_proxy_headers: bool = False,
        clock=time.monotonic,
    ) -> None:
        self.app = app
        self.limit = limit
        self.window_s = window_s
        self.strict_paths = strict_paths or {}
        self.trust_proxy_headers = trust_proxy_headers
        self.clock = clock
        self._hits: dict[tuple[str, str], deque[float]] = {}

    def _client_ip(self, scope: Scope) -> str:
        if self.trust_proxy_headers:
            forwarded = dict(scope["headers"]).get(b"x-forwarded-for")
            if forwarded:
                return forwarded.decode("latin-1").split(",")[0].strip()
        client = scope.get("client")
        return client[0] if client else "unknown"

    def _bucket_and_limit(self, path: str) -> tuple[str, int]:
        for prefix, limit in self.strict_paths.items():
            if path.startswith(prefix):
                return prefix, limit
        return "default", self.limit

    def _allow(self, key: tuple[str, str], limit: int) -> tuple[bool, int]:
        now = self.clock()
        if len(self._hits) > MAX_TRACKED_CLIENTS:
            self._prune(now)
        hits = self._hits.setdefault(key, deque())
        while hits and now - hits[0] >= self.window_s:
            hits.popleft()
        if len(hits) >= limit:
            return False, max(1, int(self.window_s - (now - hits[0])) + 1)
        hits.append(now)
        return True, 0

    def _prune(self, now: float) -> None:
        for key in [k for k, v in self._hits.items() if not v or now - v[-1] >= self.window_s]:
            del self._hits[key]

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or not scope["path"].startswith("/api"):
            await self.app(scope, receive, send)
            return
        bucket, limit = self._bucket_and_limit(scope["path"])
        allowed, retry_after = self._allow((self._client_ip(scope), bucket), limit)
        if not allowed:
            await _send_json(
                send,
                429,
                {"detail": "Too many requests. Slow down and retry shortly."},
                [(b"retry-after", str(retry_after).encode())],
            )
            return
        await self.app(scope, receive, send)
