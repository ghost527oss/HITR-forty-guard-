# Contributing

## Setup
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements-dev.txt
(cd frontend && npm ci)
pre-commit install   # optional: pip install pre-commit
```

## Checks that must pass (same as CI)
```bash
ruff check . && ruff format --check .          # Python lint and format
bandit -q -r backend/app api                   # Python security scan
mypy                                           # Python types
(cd backend && pytest --cov=app --cov-fail-under=90)
(cd frontend && npm run lint && npx tsc --noEmit && npm run test:coverage && npm run build)
```

## Conventions
- Open a pull request from a branch. Do not push to `main`.
- Keep changes small and add or update tests for behavior changes.
- Add a line to `CHANGELOG.md` for user-visible changes.
- Never commit secrets. Use `backend/.env` (gitignored) and see `docs/secrets.md`.
- Backend dependencies: edit `backend/requirements.txt`, then regenerate `backend/requirements.lock`
  with `pip freeze` from a clean environment.
