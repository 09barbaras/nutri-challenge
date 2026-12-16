# Nutritionist Appointments

Guests search for nutritionists by name or service and location, nearest first, and request an appointment. Nutritionists accept or reject those requests, and the guest is notified by email.

A Rails API (`backend/`) and a React app (`frontend/`) that talk only over HTTP.

## Quick start

Needs only Docker.

```bash
docker compose up
```

After a pull that changes the backend's gems, rebuild the API image: `docker compose up --build`.

- App: http://localhost:5173 (the search page with the seeded nutritionists)
- API: http://localhost:3000 (health check: `/api/v1/health`)
- Sent emails: http://localhost:3000/letter_opener (emails are saved here, never sent)
- Background jobs: http://localhost:3000/sidekiq

## Try it

1. Open http://localhost:5173 and pick a service on a nutritionist's card.
2. Click **Schedule appointment**, fill in your name and email, pick a weekday in the calendar and a time (09:00 to 19:00, Lisbon time), and send it.
3. The modal confirms the request. Invalid fields show their errors inline.

As a nutritionist:

4. Click **Are you a nutrition professional?** at the top right (or open http://localhost:5173/nutritionists).
5. Pick a nutritionist. There's no sign-in: the picker lets you act as anyone. The pending count shows who has requests waiting (after `bin/rails db:seed`).
6. Pick **João Ferreira**: three pages of pending requests, soonest first. Use the arrows to page through. Requests that already started are hidden.
7. Click **Answer request** on a card: **Reject** declines it; **Accept** confirms it and declines the pending requests that overlap it (the modal says how many first). Try one of João's overlapping 10:00 group: the three cards leave, and the back-to-back pair at 14:00 and 15:00 stays.
8. Open http://localhost:3000/letter_opener: one email per answered request. Accepting one of the overlapping group sends 1 "confirmed" and 2 "declined" emails.

Demo data from `bin/rails db:seed` (dates are relative to the day you seed; a later run moves them forward):

- **João Ferreira:** an overlapping group of three on the 3rd weekday from today at 10:00, a back-to-back pair at 14:00–15:00 and 15:00–16:00, two more later on, and one from the last weekday that is hidden.
- **Rui Almeida:** two pending requests. **Catarina Lopes:** one.
- Accepted requests on the next two weekdays block those times for new requests.

## Local development

Prerequisites: Ruby 3.4.13 (rbenv, pinned in `backend/.ruby-version`), Node 24 (pinned in `.nvmrc`), Docker, and the Postgres client tools (`pg_dump`, `psql`; no server).

The schema lives in `backend/db/structure.sql`, which Rails writes with `pg_dump` and loads with `psql`. On macOS:

```bash
brew install libpq && echo 'export PATH="$(brew --prefix libpq)/bin:$PATH"' >> ~/.zshrc
```

Postgres with PostGIS runs in Docker (`postgis/postgis:17-3.5-alpine`). That image has no arm64 build, so on Apple Silicon it runs emulated as amd64 (set in `docker-compose.yml`). Redis, which holds the background job queue, runs in Docker too.

```bash
docker compose up db redis
```

Upgrading from a checkout before F1.3 (plain Postgres image)? Run `docker compose down` and then `docker compose up db` to pull the new image. Your existing data volume keeps working.

Backend (installs gems, prepares the database, adds seed data, starts the server on :3000):

```bash
cd backend && bin/setup
```

`bin/setup` runs pending migrations and adds any new seed records. It never changes records that already exist, so your local edits and records stay. Run it the first time and after a pull that changes the database or the seeds; otherwise `bin/rails server` is enough. For a clean copy of the seed data, run `bin/setup --reset`.

Emails to patients are sent by a background job, so start the Sidekiq worker in a second terminal. Without it, emails wait in the queue:

```bash
cd backend && bundle exec sidekiq
```

Development-only pages:

- Sent emails: http://localhost:3000/letter_opener (saved, never sent)
- Background jobs: http://localhost:3000/sidekiq

Swagger UI for the API is at http://localhost:3000/api-docs (development only).
The nutritionist endpoints (**Appointment requests**) act as the nutritionist in
the `X-Nutritionist-Id` header, which stands in for signing in: click
**Authorize** and enter a nutritionist id (from `/api/v1/nutritionists/picker`).

Frontend (dev server on :5173):

```bash
cd frontend && npm ci && npm run dev
```

Nothing needs configuring. To override the defaults (database credentials, CORS origin, Redis URL, email sender, API URL), see `.env.example` and `frontend/.env.example`.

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
- [x] F1 Search
- [x] F2 Request appointment
- [x] F3 Answer request
- [ ] F4 Polish & E2E (ready to submit; every later merge keeps it so)
- [ ] F5 Location input and crosshair (extra mile)
- [ ] F6 i18n EN/PT (extra mile)
- [ ] F7 Elasticsearch adapter (extra mile)

Next steps, not planned: history of answered requests, online services (see [docs/PLAN.md](docs/PLAN.md) §4).

## Decisions

Scope, decisions, assumptions and open questions live in [docs/PLAN.md](docs/PLAN.md).
