# Nutritionist Appointments

Guests search for nutritionists by name or service and location, nearest first, and request an appointment. Nutritionists accept or reject those requests, and the guest is notified by email.

A Rails API (`backend/`) and a React app (`frontend/`) that talk only over HTTP.

## Quick start

Needs only Docker.

```bash
docker compose up
```

- App: http://localhost:5173 (the search page with the seeded nutritionists)
- API: http://localhost:3000 (health check: `/api/v1/health`)

## Local development

Prerequisites: Ruby 3.4.13 (rbenv, pinned in `backend/.ruby-version`), Node 24 (pinned in `.nvmrc`), Docker.

Postgres runs in Docker:

```bash
docker compose up db
```

Backend (installs gems, prepares the database, adds seed data, starts the server on :3000):

```bash
cd backend && bin/setup
```

`bin/setup` runs pending migrations and adds any new seed records. It never changes records that already exist, so your local edits and records stay. Run it the first time and after a pull that changes the database or the seeds; otherwise `bin/rails server` is enough. For a clean copy of the seed data, run `bin/setup --reset`.

Swagger UI for the API is at http://localhost:3000/api-docs (development only).

Frontend (dev server on :5173):

```bash
cd frontend && npm ci && npm run dev
```

Nothing needs configuring. To override the defaults (database credentials, CORS origin, API URL), see `.env.example` and `frontend/.env.example`.

## Tests and checks

The same commands CI runs.

Backend, from `backend/`:

```bash
bin/rubocop && bin/brakeman --no-pager && bundle exec rspec
```

Frontend, from `frontend/`:

```bash
npm run lint && npm run format:check && npm test && npm run build
```

## Project layout

```
backend/    Rails 8 API-only app (RSpec, rswag)
frontend/   React + Vite app (JavaScript, Tailwind v4, Vitest)
docs/       PLAN.md (scope, decisions, open questions) and per-feature task lists
```

## Status

- [x] F0 Project skeleton and tooling
- [ ] F1 Search
- [ ] F2 Request appointment
- [ ] F3 Answer request
- [ ] F4 i18n EN/PT (extra mile)
- [ ] F5 Elasticsearch adapter (extra mile)
- [ ] F6 Online services (optional)

## Decisions

Scope, decisions, assumptions and open questions live in [docs/PLAN.md](docs/PLAN.md).
