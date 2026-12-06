"""Exception hierarchy for the FortyGuard client (re-exported by fortyguard_client)."""

from __future__ import annotations


class FortyGuardError(Exception):
    """Base class for every FortyGuard failure."""


class FortyGuardConfigError(FortyGuardError):
    """No API key configured."""


class FortyGuardRequestError(FortyGuardError):
    """400/422 — our request was invalid. Not billed."""


class FortyGuardAuthError(FortyGuardError):
    """401 — missing or invalid API key."""


class FortyGuardPlanError(FortyGuardError):
    """403 — the key's plan does not include this endpoint."""


class FortyGuardNotFoundError(FortyGuardError):
    """404 — activity not found. The docs warn this is NORMAL immediately after
    submitting an activity, so callers polling /v1/status should treat it as
    'not ready yet' rather than as a failure."""


class FortyGuardRateLimitError(FortyGuardError):
    """429 — rate limited; caller should back off and retry."""


class FortyGuardServerError(FortyGuardError):
    """5xx, or a Completed response with no usable result."""


class FortyGuardTransportError(FortyGuardError):
    """Network failure, timeout, or unparseable body."""


class FortyGuardTaskFailedError(FortyGuardError):
    """The async task reached terminal status 'Failed'. Not billed."""


class FortyGuardTimeoutError(FortyGuardError):
    """Polling budget exhausted. Carries activity_id so the task is recoverable."""

    def __init__(self, message: str, activity_id: str):
        super().__init__(message)
        self.activity_id = activity_id


class FortyGuardAreaError(FortyGuardRequestError):
    """AOI violates a documented area or coverage constraint."""
