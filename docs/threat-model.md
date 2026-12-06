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
| T1 | API key leaked via git | `.env*` gitignored, `.env.example` holds blanks only, gitleaks scans every push, docs/secrets.md | Low. Add secret scanning in GitHub settings. |
| T2 | API key leaked in a response | `/api/fortyguard/selfcheck` reports only whether a key is set and its length | Low |
| T3 | Key exposed to the browser | The frontend only calls our `/api/*`. No secret has a `VITE_` prefix. | Low |
| T4 | Malformed or abusive input | FastAPI/Pydantic validation, `Query` bounds on lat/lng/length, `wait_s` capped at 25 | Low |
| T5 | Upstream failure or slowness | Timeouts on all `httpx` calls, Overpass failures fall back to offline heuristics, FortyGuard errors map to 4xx/5xx codes | Low |
| T6 | Quota exhaustion (cost DoS) | Per-IP rate limit on `/api` (120/min) and a stricter one on `/api/heat/area` (10/min), one heatmap task per area, 429 passed through, mock provider when no key | Low to medium. Limits are per instance (in memory), so serverless hosts need an edge limit too. |
| T7 | Cross-origin abuse | CORS allows only `ALLOWED_ORIGINS` (local dev by default), methods limited to GET/POST/OPTIONS, no cookies or sessions | Low. Set `ALLOWED_ORIGINS` for each deployment. |
| T8 | Vulnerable dependency | `pip-audit` and `npm audit` in CI, Dependabot, pinned `backend/requirements.lock` | Low |
| T9 | Prompt or content injection in the assistant | The assistant is rule-based over bundled or Supabase rows, with no model calls and no code execution | Low |
| T11 | Clickjacking, MIME sniffing, oversized bodies | Security headers middleware (`nosniff`, `X-Frame-Options`, referrer and permissions policy), 64 KB request body limit | Low. No strict CSP yet. |
| T10 | Unsafe medical guidance | Content is labelled general first aid, not medical advice, with emergency numbers first | Medium. Needs expert review. |

## Out of scope / known gaps
- No authentication. All endpoints are public by design.
- Rate limits are in memory and per instance. Add an edge or WAF limit for production.
- `X-Forwarded-For` is trusted only when `TRUST_PROXY_HEADERS=true`. Set it only behind a proxy you control.
- No Content-Security-Policy yet. It needs testing against MapLibre workers and the three.js scene.
