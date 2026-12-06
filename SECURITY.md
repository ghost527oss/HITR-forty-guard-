# Security Policy

## Reporting a vulnerability
Please report vulnerabilities privately through GitHub's
[private vulnerability reporting](https://github.com/ghost527oss/HITR-forty-guard-/security/advisories/new).
Do not open a public issue. Expect an acknowledgement within 7 days.

## Supported versions
Only the latest commit on `main` is supported.

## Handling of secrets
- Real keys live only in a gitignored `backend/.env` or in the hosting provider's environment variables.
- The frontend never receives a secret. Only the public Supabase publishable key may be used client-side.
- See [`docs/secrets.md`](docs/secrets.md) and the [threat model](docs/threat-model.md).

## Automated checks
CI runs `bandit`, `pip-audit`, `npm audit`, gitleaks secret scanning and CodeQL on every push, pull request and weekly. Dependabot opens update PRs
for pip, npm and GitHub Actions.
