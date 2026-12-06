# Threat model

Scope: the HITR FastAPI backend (`backend/`, deployed also as a Vercel function via `api/index.py`) and
the React frontend (`frontend/`). Last reviewed with version 0.8.0.

## Assets
| Asset | Why it matters |
|---|---|
| `FORTYGUARD_API_KEY` | Billed per request. A leaked key lets others spend our credits. |
| `SUPABASE_SECRET_KEY` | Full database access. Never needed by the running app today. |
| `GEMINI_API_KEY` | Billed or quota-limited. Not currently used by the code. |
| Knowledge base content | Heat-health guidance. Wrong content could mislead users. |
| Service availability | Used during emergencies and demos. |

## Trust boundaries
1. Browser to backend (`/api/*`). Untrusted input.
2. Backend to FortyGuard, Overpass (OpenStreetMap) and Supabase. Third-party responses are untrusted.
3. Environment variables to process. Trusted, but must not leak into responses or logs.

## Threats and mitigations
| # | Threat | Mitigation | Residual risk |
|---|---|---|---|
| T1 | API key leaked via git | `.env*` gitignored, `.env.example` holds blanks only, CI scans nothing secret-bearing, docs/secrets.md | Low. Add secret scanning in GitHub settings. |
| T2 | API key leaked in a response | `/api/fortyguard/selfcheck` reports only whether a key is set and its length | Low |
| T3 | Key exposed to the browser | The frontend only calls our `/api/*`. No secret has a `VITE_` prefix. | Low |
| T4 | Malformed or abusive input | FastAPI/Pydantic validation, `Query` bounds on lat/lng/length, `wait_s` capped at 25 | Low |
| T5 | Upstream failure or slowness | Timeouts on all `httpx` calls, Overpass failures fall back to offline heuristics, FortyGuard errors map to 4xx/5xx codes | Low |
| T6 | Quota exhaustion (cost DoS) | One heatmap task per area, 429 passed through, mock provider when no key | Medium. No per-client rate limiting. |
| T7 | Cross-origin abuse | CORS allows `*` without credentials. No cookies or sessions exist. | Medium. Restrict origins in production. |
| T8 | Vulnerable dependency | `pip-audit` and `npm audit` in CI, Dependabot, pinned `backend/requirements.lock` | Low |
| T9 | Prompt or content injection in the assistant | The assistant is rule-based over bundled or Supabase rows, with no model calls and no code execution | Low |
| T10 | Unsafe medical guidance | Content is labelled general first aid, not medical advice, with emergency numbers first | Medium. Needs expert review. |

## Out of scope / known gaps
- No authentication. All endpoints are public by design.
- No per-IP rate limiting. Use the host's edge limits.
- Restrict `allow_origins` before any deployment that serves private data.
