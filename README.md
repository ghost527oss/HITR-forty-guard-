# HITR - Heat Intelligence & Territorial Resilience

[![CI](https://github.com/ghost527oss/HITR-forty-guard-/actions/workflows/ci.yml/badge.svg)](https://github.com/ghost527oss/HITR-forty-guard-/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

FortyGuard Hackathon'26, Track 01 (Resilient Cities & Infrastructure) and Track 06 (Agentic AI).

HITR turns a heat map into a ranked, location-specific action plan for cities, farmers and communities:
where to plant trees, add shelter-belts and shade, place water stations and orient buildings. It uses
FortyGuard's hyperlocal Temperature API. The program does the analysis. The assistant only explains it and
never invents a number, coordinate or physical claim.

## Quick start
```bash
git clone https://github.com/ghost527oss/HITR-forty-guard-.git && cd HITR-forty-guard-

# backend (http://127.0.0.1:8000, docs at /docs)
python3 -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements-dev.txt
cd backend && uvicorn app.main:app --reload

# frontend (new terminal, http://localhost:5173)
cd frontend && npm ci && npm run dev
```
With no API key the backend uses a mock heat model, so everything works offline. Windows steps are in
[`RUNNING.md`](RUNNING.md).

## Architecture
```
frontend/ (React 18, TypeScript, Vite, Tailwind, MapLibre GL, three.js)
   | HTTP /api/*
backend/app/
   main.py          FastAPI app, CORS, serves built frontend
   routers/         heat, fortyguard, analysis, planner, ai, cities  (thin HTTP layer)
   services/        planner, heat_provider (real|mock), fortyguard_client, heatmap_service,
                    landuse, accessibility, knowledge, assistant, city_simulation
   data/            bundled seed data (offline fallback)
   |-- FortyGuard Temperature API   (heat data, key required)
   |-- OpenStreetMap / Overpass     (land use, nearby places, no key)
   `-- Supabase (optional)          (knowledge database, falls back to seed data)
api/index.py        Vercel serverless entry (wraps the same FastAPI app)
db/                 schema and seed SQL
```
More detail: [`docs/architecture.md`](docs/architecture.md), [`docs/algorithm.md`](docs/algorithm.md).

## Configuration
Copy `backend/.env.example` to `backend/.env`. Never commit real keys. See [`docs/secrets.md`](docs/secrets.md).

| Variable | Default | Purpose |
|---|---|---|
| `FORTYGUARD_API_KEY` | empty | Real heat data. Empty means mock data. |
| `FORTYGUARD_PLAN` | `basic` | Plan tier: `basic`, `startup` or `premium`. |
| `FORTYGUARD_BASE_URL` | empty | Override the API base URL. |
| `HEAT_PROVIDER` | `auto` | `auto`, `real` or `mock`. |
| `KNOWLEDGE_PROVIDER` | `auto` | `auto`, `supabase` or `seed`. |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | empty | Optional knowledge database. |
| `SUPABASE_SECRET_KEY` | empty | Sensitive. Not needed to run the app. |
| `GEMINI_API_KEY` | empty | Reserved, not used yet. |
| `ALLOWED_ORIGINS` | local dev origins | Comma-separated CORS origins. Set to your frontend URL in production. |
| `RATE_LIMIT_ENABLED`, `RATE_LIMIT_PER_MINUTE`, `RATE_LIMIT_HEAT_AREA_PER_MINUTE` | `true`, `120`, `10` | Per-IP rate limits for `/api`. |
| `TRUST_PROXY_HEADERS` | `false` | Set `true` only behind a proxy you control, so `X-Forwarded-For` is used. |
| `APP_ENV` | `development` | Environment label shown by `/api`. |
| `VITE_API_TARGET` (frontend) | `http://127.0.0.1:8000` | Backend URL for the Vite dev proxy. |

## Development
```bash
ruff check . && ruff format --check . && mypy && bandit -q -r backend/app api
cd backend && pytest --cov=app --cov-fail-under=90
cd frontend && npm run lint && npx tsc --noEmit && npm run test:coverage && npm run build
```
CI runs the same commands plus `pip-audit`, `npm audit`, gitleaks and CodeQL. See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Docs
- [`PLAN.md`](PLAN.md): product concept, decisions, roadmap
- [`CHANGELOG.md`](CHANGELOG.md): versioned changes
- [`docs/product.md`](docs/product.md), [`docs/algorithm.md`](docs/algorithm.md), [`docs/ai.md`](docs/ai.md)
- [`docs/data.md`](docs/data.md), [`docs/architecture.md`](docs/architecture.md), [`docs/judging.md`](docs/judging.md)
- [`SECURITY.md`](SECURITY.md) and [`docs/threat-model.md`](docs/threat-model.md)

## License
[MIT](LICENSE)
