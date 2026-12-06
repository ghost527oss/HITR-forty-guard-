"""Tests for CORS, security headers, body size limit and rate limiting."""

from app.config import Settings
from app.security import BodySizeLimitMiddleware, RateLimitMiddleware, SecurityHeadersMiddleware
from fastapi import FastAPI
from fastapi.testclient import TestClient


def _mini_app(**limiter_kwargs) -> TestClient:
    mini = FastAPI()

    @mini.get("/api/ping")
    def ping():
        return {"ok": True}

    @mini.get("/api/heat/area")
    def area():
        return {"ok": True}

    @mini.get("/other")
    def other():
        return {"ok": True}

    @mini.post("/api/echo")
    def echo(body: dict):
        return body

    mini.add_middleware(BodySizeLimitMiddleware, max_bytes=100)
    mini.add_middleware(RateLimitMiddleware, **limiter_kwargs)
    mini.add_middleware(SecurityHeadersMiddleware)
    return TestClient(mini)


def test_security_headers_present(client):
    res = client.get("/api/health")
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "SAMEORIGIN"
    assert "referrer-policy" in res.headers
    assert "permissions-policy" in res.headers


def test_cors_allows_listed_origin_only(client):
    ok = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:5173"
    bad = client.get("/api/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in bad.headers


def test_cors_origins_parsing():
    s = Settings(allowed_origins=" https://a.com , ,https://b.com ")
    assert s.cors_origins == ["https://a.com", "https://b.com"]
    assert "*" not in Settings().cors_origins


def test_rate_limit_blocks_after_limit_and_sets_retry_after():
    c = _mini_app(limit=3)
    assert [c.get("/api/ping").status_code for _ in range(3)] == [200, 200, 200]
    res = c.get("/api/ping")
    assert res.status_code == 429
    assert int(res.headers["retry-after"]) >= 1
    assert res.headers["x-content-type-options"] == "nosniff"


def test_rate_limit_ignores_non_api_paths():
    c = _mini_app(limit=1)
    assert all(c.get("/other").status_code == 200 for _ in range(5))


def test_rate_limit_strict_path_has_own_bucket():
    c = _mini_app(limit=100, strict_paths={"/api/heat/area": 2})
    assert [c.get("/api/heat/area").status_code for _ in range(3)] == [200, 200, 429]
    assert c.get("/api/ping").status_code == 200


def test_rate_limit_window_expires():
    now = [0.0]
    c = _mini_app(limit=1, window_s=60, clock=lambda: now[0])
    assert c.get("/api/ping").status_code == 200
    assert c.get("/api/ping").status_code == 429
    now[0] = 61.0
    assert c.get("/api/ping").status_code == 200


def test_rate_limit_proxy_header_only_when_trusted():
    untrusted = _mini_app(limit=1, trust_proxy_headers=False)
    assert untrusted.get("/api/ping", headers={"X-Forwarded-For": "1.1.1.1"}).status_code == 200
    assert untrusted.get("/api/ping", headers={"X-Forwarded-For": "2.2.2.2"}).status_code == 429
    trusted = _mini_app(limit=1, trust_proxy_headers=True)
    assert trusted.get("/api/ping", headers={"X-Forwarded-For": "1.1.1.1"}).status_code == 200
    assert trusted.get("/api/ping", headers={"X-Forwarded-For": "2.2.2.2, 9.9.9.9"}).status_code == 200
    assert trusted.get("/api/ping", headers={"X-Forwarded-For": "1.1.1.1"}).status_code == 429


def test_rate_limiter_prunes_old_clients(monkeypatch):
    import app.security as sec

    monkeypatch.setattr(sec, "MAX_TRACKED_CLIENTS", 2)
    now = [0.0]
    limiter = RateLimitMiddleware(app=None, limit=5, window_s=10, clock=lambda: now[0])
    for i in range(3):
        limiter._allow((f"ip{i}", "default"), 5)
    now[0] = 100.0
    limiter._allow(("new", "default"), 5)
    assert set(limiter._hits) == {("new", "default")}


def test_body_size_limit():
    c = _mini_app(limit=100)
    assert c.post("/api/echo", json={"a": "x"}).status_code == 200
    assert c.post("/api/echo", json={"a": "x" * 500}).status_code == 413


def test_body_size_invalid_content_length_rejected():
    c = _mini_app(limit=100)
    res = c.post("/api/echo", content=b"{}", headers={"Content-Length": "abc", "Content-Type": "application/json"})
    assert res.status_code in (400, 413)


def test_ai_question_length_limit(client):
    assert client.post("/api/ai/ask", json={"question": "x" * 501}).status_code == 422


def test_rate_limit_enabled_by_default(monkeypatch):
    monkeypatch.delenv("RATE_LIMIT_ENABLED", raising=False)
    assert Settings().rate_limit_enabled is True
