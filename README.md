# Nutritionist Appointments

Patients search for nutritionists by name or service, nearest first, and request an appointment for one of their services. Nutritionists see their pending requests and accept or reject them; accepting one rejects the other pending requests that overlap it. Every patient whose request was answered gets an email. The app and its emails are in English or Portuguese.

| Search (for patients) |
| --- |
| ![Search page](docs/screenshots/search.png) |

| Pending requests (for nutritionists) |
| --- |
| ![Requests page](docs/screenshots/requests.png) |

## Stack

- **Backend** (`backend/`): Rails 8.1 API-only, PostgreSQL 17 with PostGIS, Sidekiq + Redis for the emails (Redis also caches geocoding), geocoder + Nominatim, Alba, Pagy, rswag (Swagger UI).
- **Frontend** (`frontend/`): React 19 + Vite, JavaScript, Tailwind CSS v4, TanStack Query, React Router.
- **Tests:** RSpec, Vitest + React Testing Library + MSW, Playwright.

The two apps share nothing but the HTTP API: each has its own dependencies, Dockerfile and CI workflow.

## Prerequisites

- **To run it:** Docker only.
- **To develop:** also Ruby 3.4.13 (rbenv, pinned in `backend/.ruby-version`), Node 24 (`.nvmrc`), and the Postgres client tools (`pg_dump`, `psql`; no server). Rails writes and loads the schema (`backend/db/structure.sql`) with them. On macOS:

  ```bash
  brew install libpq && echo 'export PATH="$(brew --prefix libpq)/bin:$PATH"' >> ~/.zshrc
  ```

The PostGIS image has no arm64 build, so on Apple Silicon the database runs emulated as amd64 (set in `docker-compose.yml`).

## Run it

### Everything in Docker

```bash
docker compose up --build
```

The first boot loads the schema and the seed data. The images copy the code, so after a pull run it with `--build` again.

- App: http://localhost:5173
- API: http://localhost:3000 (health check: `/api/v1/health`)
- Sent emails: http://localhost:3000/letter_opener (saved, never sent)
- Background jobs: http://localhost:3000/sidekiq
- API docs (Swagger UI): http://localhost:3000/api-docs

### Or the apps locally

Postgres and Redis stay in Docker:

```bash
docker compose up db redis
```

Backend (installs gems, prepares and seeds the database, starts the API on :3000):

```bash
cd backend && bin/setup
```

`bin/setup` only adds what is missing, so your own records stay. After that, `bin/rails server` is enough; `bin/setup --reset` gives a clean copy of the seed data.

Sidekiq sends the emails. Run it in a second terminal, or emails wait in the queue:

```bash
cd backend && bundle exec sidekiq
```

Run Sidekiq where the API runs: both local, or both in Docker. Mixed, the emails are saved where that API's `/letter_opener` can't see them, and a Docker Sidekiq runs the code baked into its image, not yours.

Frontend (dev server on :5173):

```bash
cd frontend && npm ci && npm run dev
```

Nothing needs configuring. To change the defaults (database, CORS origin, Redis, email sender, API URL), see `.env.example` and `frontend/.env.example`.

## Try it

As a patient:

1. Open http://localhost:5173, search "follow", and pick a service on a card.
2. Click **Schedule appointment**, fill in a name and email, a weekday and a time, and send it.

As a nutritionist:

3. Click **Are you a nutrition professional?** (top right). There is no sign-in: pick anyone.
4. Pick **João Ferreira** and answer one of the three overlapping requests (10:00, 10:00, 10:30) with **Accept**. The other two overlapping cards leave; the back-to-back pair at 14:00 and 15:00 stays.
5. Open http://localhost:3000/letter_opener: 1 "confirmed" and 2 "declined" emails.

In Portuguese:

6. Pick **Português** in the footer: the whole app switches, and a reload keeps it. A request sent now gets its email in Portuguese.

The seed dates are relative to the day you seed. In the API docs, the nutritionist endpoints act as the nutritionist in the `X-Nutritionist-Id` header (a sign-in stand-in): click **Authorize** and enter an id from `/api/v1/nutritionists/picker`.

## How it was built

[`docs/PLAN.md`](docs/PLAN.md) is the source of truth: scope, decisions, the data model, and the questions sent to the recruiter. Each feature (F0 to F4) was first questioned until nothing was open, then written as a task list in [`docs/features/`](docs/features/) and approved. It shipped as thin vertical sub-steps, each one small, working and tested, with its own branch, review and PR. Domain rules were written tests first. [`CLAUDE.md`](CLAUDE.md) is the working agreement.

## Testing

See the full testing strategy in [`docs/PLAN.md` §5](docs/PLAN.md#5-testing-strategy).

| Layer | Tool | What |
| --- | --- | --- |
| Models | RSpec | Validations, scopes, and the database constraints hit directly |
| Services and queries | RSpec | Search order, Create/Accept/Reject rules, concurrency (real threads) |
| API | RSpec request specs (rswag) | Status codes, JSON, permissions; they also generate the Swagger docs |
| Jobs and mailers | RSpec + Sidekiq testing | Email content, sent once, retries, enqueued after commit |
| Frontend | Vitest + Testing Library + MSW | Components and pages against a mocked API |
| End to end | Playwright (Chromium) | Search → schedule; accept → overlaps vanish → emails; footer → Português → reload |

The commands CI runs:

```bash
cd backend && bin/rubocop && bin/brakeman --no-pager && bundle exec rspec
```

RSpec writes a coverage report to `backend/coverage/index.html` and fails below 90%.

```bash
cd frontend && npm run lint && npm run format:check && npm test && npm run build
```

End to end, with the stack up (`docker compose up --build`). It **reseeds the Docker database** (`db:seed:replant`) and empties the inbox first:

```bash
cd frontend && npx playwright install chromium && npm run e2e
```

On Linux, install the browser with `npx playwright install --with-deps chromium` (as CI does).

## Product decisions

Details and reasons are in [`docs/PLAN.md`](docs/PLAN.md) §2a–2b and the feature docs.

- **One pending request per patient** (by email), across all nutritionists. A new request cancels the old one, with no email; the success message says what it replaced.
- **Times:** weekdays, on a 30-minute grid from 09:00, ending by 19:00 Lisbon time, up to 6 months ahead.
- **A time already accepted can't be requested** (422). Pending requests may overlap: the nutritionist chooses.
- **Accept rejects the overlapping pending requests**, and each of those patients gets the "declined" email. Back-to-back requests don't overlap.
- **Only future pending requests are listed**, soonest first; a request whose time has passed can't be answered (422).
- **Emails:** "confirmed" or "declined", with the service, date, time and place; the declined one links back to the search.
- **No sign-in:** a picker lets you act as any nutritionist.
- **Search** matches a name or a service, ignoring case and accents, and sorts by distance from a location: a Portuguese city, town or village typed in the Location field (`?location=`), the patient's position from the crosshair (`?lat=&lng=`, rounded to about 11 m; the browser asks for permission on the first click), or Braga when it's blank or not found. Each card shows the selected service's distance; a typed place that isn't found shows a banner and uses Braga.
- **Languages:** English and Portuguese (pt-PT), picked from the footer. The app starts in the language of `?lng=`, else the one picked before, else the browser's, and English otherwise. The API answers in the request's `Accept-Language`; emails go out in the language the request was made in. Prices, distances and dates follow the language, always in Lisbon time. Emails say "Ana Rodrigues", not "Dr. Ana Rodrigues": Portuguese would need Dr./Dra., and there is no gender field.

### The database enforces the rules

The services check these first, but Postgres has the last word, so a race or a bug can't break them:

- one pending request per patient (partial unique index);
- no two accepted requests of one nutritionist overlap (`btree_gist` exclusion constraint);
- a request's nutritionist is its service's nutritionist (composite foreign key);
- `ends_at` after `starts_at`, and `answered_at` set exactly when accepted or rejected (`CHECK`s);
- unique license numbers and patient emails, positive durations, non-negative prices.

`locations.coords` also has a GiST index, the standard spatial index, ready for radius and nearest-neighbour queries as data grows (today's ordering over a few rows doesn't need it).

## Known limitations and trade-offs

- **Emails are at least once.** The job checks `notified_at` before sending, but a crash between sending and saving it sends a second email.
- **An email can be lost if Redis is down when a request is answered.** The answer is saved and the nutritionist sees it; the job that couldn't be queued is logged and not retried.
- **Emails are enqueued after the service's own commit.** If a caller ever wraps Accept or Reject in an outer transaction (none does today), the jobs would go out before that one commits.
- **Geocoding uses the public Nominatim**, whose policy allows 1 request per second with an identifying User-Agent (set `NOMINATIM_USER_AGENT` to your own). Answers are cached in Redis for 30 days; if Nominatim is down or slow (3 s), the search falls back to Braga instead of failing.
- **Only cities, towns and villages count as a location**, so streets, postcodes and business names fall back to Braga.
- **"Use my location" needs `localhost` or https and the browser's permission.** When it's blocked or fails, a short message under the field says so and nothing else changes.
- **A patient is identified only by their email** (there is no sign-in). Anyone who books with that email replaces the patient's pending request, sees which nutritionist and time it was for, and changes the name on file. The patient whose request is replaced gets no email.
- **Data isn't translated:** names, titles, service names and clinics are shown as stored. Translating them needs translated columns per record.
- **Review fixes left undone (F8.10–F8.14):** every *Answer request* button has the same accessible name; `API_URL` falls back to `localhost:3000` in a production build too; each page writes its own loading, error and empty states (no shared component); there is no error boundary, so a render error shows a blank page; Lisbon time is formatted in two modules (`slots`, `lisbonTime`).
- **No typo tolerance** in search (F7, Elasticsearch, not done), **no history** of answered requests, **no online services** (next steps).

## Status

- [x] F0 Project skeleton and tooling
- [x] F1 Search
- [x] F2 Request appointment
- [x] F3 Answer request
- [x] F4 Polish & E2E (ready to submit; every later merge keeps it so)
- [x] F5 Location input and crosshair (extra mile)
- [x] F6 i18n EN/PT (extra mile)
- [ ] F7 Elasticsearch adapter (extra mile): not done
- [x] F8 Review fixes F8.1–F8.9 (F8.10–F8.14 not done, see Known limitations)
