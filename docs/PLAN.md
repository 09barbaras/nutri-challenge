# Nutritionist Appointments — Build Plan

## Context

This plan is for a code challenge: a web app where **guests** search for nutritionists (by name/service and location, sorted by distance) and request an appointment, and **nutritionists** accept or reject those requests, with the guest notified by email. Source: `~/Downloads/eng-full-stack-web-challenge-appointment-requests-.pdf` (includes 2 reference mockups).

**Evaluation order (from the PDF):** 1. use-case coverage → 2. **design accuracy against the mockups** → 3. database design → 4. code quality. The plan prioritises in that order.

The work starts from an empty folder. **Process:** this master plan is approved first. Then each feature is grilled and broken into small, detailed tasks (one agent per feature), and **we don't move to the next feature without the user's approval.**

---

## 1. Decisions taken

| Area | Decision | Why |
| --- | --- | --- |
| Backend | Latest Rails 8.x in API-only mode (`--skip-solid --skip-kamal --skip-thruster --skip-test`, RSpec instead of Minitest) with rack-cors, **API under `/api/v1`**, JSON serializers: open (§2b Q-I) | Clean separation, easy to test with request specs |
| Frontend | React + Vite as a standalone app in `frontend/`, fully separate from the Rails API in `backend/` (no `vite_ruby`). Same repo, but each has its own dependencies, config, Dockerfile, dev server and CI job, and they talk only over HTTP. **JavaScript (JSX)**, no TypeScript (§2b Q-A); Node 24 LTS pinned in `.nvmrc` | Behaves like two repos: either folder could move out unchanged |
| Routing (FE) | React Router: `/` (search), `/nutritionists` (**impersonation picker**), `/nutritionists/:id/requests` | Easy manual testing; the header link "Are you a nutrition professional?" → `/nutritionists` |
| Data fetching | TanStack Query | Caching and invalidation after accept/reject |
| Styling | TailwindCSS **v4** (`@tailwindcss/vite`) with the exact colour tokens in §6, declared in an `@theme` block | Extra mile and design accuracy |
| DB | PostgreSQL (extensions `pg_trgm`, `unaccent`; `btree_gist` / `citext` open in §2b) | — |
| Geo | **`geocoder` gem + Nominatim** (no key), `countrycodes: pt`, cached in `Rails.cache`; distance computed in SQL from the origin | Realistic and cheap; seeds store lat/lng |
| Search | A `NutritionistSearch` query object (Postgres) behind one interface; Elasticsearch adapter later (extra mile) | Core features are never blocked on Elasticsearch |
| Jobs/Email | **Sidekiq + Redis**. Emails are sent by a dedicated background job that checks whether the email was already sent before sending, and retries on failure (detail in §2b Q-E). `letter_opener_web` in dev. Added in F8, not in F0 | User requirement: idempotent, retryable |
| i18n | **The whole app is translated, EN + PT, language selector: open (§2b Q-J).** `react-i18next` handles every page and the modal; `rails-i18n` covers what Rails renders (emails, API validation messages) | Extra mile |
| API docs | **rswag**: API request specs double as OpenAPI docs; Swagger UI at `/api-docs`. Added in F0.3 with the first `/api/v1` endpoint | Docs can't drift from the code; reviewers can explore the API in the browser |
| Pagination | `pagy`, **5 per page** (seeds give about 3 pages) | Matches the mockup's pagination |
| Infra | **Hybrid** (§2b Q-F): develop locally with Postgres (later Redis) in Docker; compose also runs the apps so reviewers only need `docker compose up` | Fast local loop; one command for reviewers |
| Time zone | `Europe/Lisbon` app-wide; API exchanges ISO-8601 with offset | Avoids off-by-one-hour bugs |

---

## 2a. Questions sent to the recruiter — answers

| # | Topic | Answer / decision |
| --- | --- | --- |
| Q1 | One pending request per guest | **Applies across all nutritionists.** We choose how to handle the old one. **Current direction:** the old pending request(s) become `cancelled`, with **no email**; the success message in the modal warns "Your previous pending request with X was cancelled." *To be finalised in F5 grilling.* |
| Q2 | Online services | **Not considered by them; the mockup is just an example. Out of core scope.** Every service has a location. *Extra mile (F12) if time is left:* online services, **excluded from location searches**. |
| Q3 | Free date/time vs slots | **Our call. To be decided in F5 grilling**, aiming for the best UX within limited time. Options: free date+time picker with validation; free date + fixed time grid (e.g. 30-min steps within fixed hours); real availability (working hours + taken slots greyed out). |
| Q4 | What the nutritionist page shows | **Our call. To be decided in F6 grilling.** Options: (a) all future requests with status filter pills (Pending / Accepted / Rejected / All); (b) a Pending view plus an "Answered" tab; (c) future requests plus a "History" of past ones. "History" can mean past, answered or both, so this needs pinning down. |

## 2b. Technical points still open (settle in feature grilling)

| # | Point | Recommendation | Settled in |
| --- | --- | --- | --- |
| Q-A | TypeScript or JavaScript | **Settled: JavaScript (JSX).** The brief only requires a JS framework; Oxlint (the Vite template's linter) and Prettier cover code quality | F0 ✅ |
| Q-B | `citext` for emails | Drop it; use Rails `normalizes :guest_email` (strip + downcase) and a plain string | F1 |
| Q-C | `btree_gist` exclusion constraint (no overlapping *accepted* requests at DB level) | Keep: one migration line, a strong DB-design point | F1 / F7 |
| Q-D | Race on create (same email, two submissions at once) | Advisory lock per email inside the transaction; the unique index is a safety net → 409 | F5 |
| Q-E | Email idempotency | `notified_at:timestamptz` on `appointment_requests`; `NotifyGuestJob` locks the row → skips if `notified_at` is set → `deliver_now` → sets `notified_at`; Sidekiq retries. At-least-once is the accepted trade-off | F8 |
| Q-F | Rails in Docker or locally | **Settled: hybrid.** Develop locally with Postgres in Docker; compose also runs `api` and `frontend` (and later `redis`/`sidekiq`) so reviewers can just run `docker compose up` | F0 ✅ |
| Q-G | Request for a slot already accepted | Block at creation with 422 "slot unavailable" | F5 |
| Q-H | Permission scoping | Accept/reject nested under the nutritionist; another nutritionist's request → 404; covered by request specs | F7 |
| Q-I | JSON serialization approach | Options: plain Ruby serializer objects, Alba, Blueprinter or Jbuilder. Decide when the first endpoint is built | F2 |
| Q-J | Language selector: placement and form | Options: EN/PT toggle in the header, a dropdown in the footer, or browser detection only with no visible selector | F9 |

---

## 3. Architecture

```
backend/                   Rails API-only app (own Gemfile, Dockerfile, CI job)
  app/models/              nutritionist, location, service, appointment_request
  app/queries/             nutritionist_search.rb  (+ search/elastic_adapter.rb later)
  app/services/            appointment_requests/create.rb, accept.rb, reject.rb
  app/services/            geo/resolve_origin.rb   (query string → lat/lng, falls back to Braga)
  app/jobs/                appointment_requests/notify_guest_job.rb
  app/controllers/api/v1   nutritionists_controller (index), appointment_requests_controller (create),
                           nutritionists/appointment_requests_controller (index, accept, reject)
  app/mailers/             appointment_request_mailer (accepted, rejected) — localized
  spec/                    models, queries, services, jobs, requests, mailers
frontend/                  Vite + React app (own package.json, Dockerfile, CI job)
  src/                     pages/, components/, api/ (client; base URL from VITE_API_URL), i18n/, styles/
  src/**/__tests__         Vitest + React Testing Library + MSW
  e2e/                     browser end-to-end tests against the running stack
docker-compose.yml         db, redis, api, sidekiq, frontend
```

The two apps share nothing but the HTTP contract in the API table below: no shared code, build or dev server. The backend allows the frontend's origin via CORS.

The logic lives in **service objects**, which wrap a transaction and return a result. Controllers stay thin, and the models hold validations, scopes and state.

### Data model

```
nutritionists        id, name, title ("Dietitian"), license_number ("2963N"), timestamps
                     idx: trigram on name

locations            id, name (optional, e.g. clinic name), address, city,
                     latitude:decimal(10,6), longitude:decimal(10,6), timestamps

services             id, nutritionist_id FK, location_id FK, name,
                     price_cents:int, currency default 'EUR', duration_minutes:int, timestamps
                     CHECK duration_minutes > 0, CHECK price_cents >= 0
                     idx: trigram on name, nutritionist_id, location_id

appointment_requests id, nutritionist_id FK, service_id FK, guest_name, guest_email,
                     starts_at:timestamptz, ends_at:timestamptz,
                     status enum (pending|accepted|rejected|cancelled),
                     answered_at, notified_at, locale, timestamps
                     CHECK ends_at > starts_at
                     UNIQUE INDEX (guest_email) WHERE status='pending'      ← one pending per guest, DB-enforced
                     EXCLUDE USING gist (nutritionist_id WITH =, tstzrange(starts_at,ends_at) WITH &&)
                          WHERE status='accepted'                           ← pending Q-C
                     idx: (nutritionist_id, status, starts_at)
```

Notes:

- **The FK sits on `services.location_id`**: a location (e.g. a clinic) can host several services.
- `nutritionist_id` is denormalised on `appointment_requests` because the nutritionist page and the overlap rule both query by it. A validation ensures it matches `service.nutritionist_id`.
- The card's **service dropdown** switches the price and the location shown.
- There is no `website_url`: the "Website" button is the non-functional "Personal Page" placeholder.
- guest_email and guest_name vs patients table TBD. Could be a patient table because this could evolve in a way for patients to login and manage their appointments. This needs to scale.
- **Auto-rejected requests also get the "rejected" email.** Cancelled ones (Q1) get none.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/nutritionists?q=&location=&page=` | Search. Returns `origin` (`{name, lat, lng, fallback}`) and nutritionists with services, location and `distance_km` |
| GET | `/api/v1/nutritionists` | Used by the impersonation picker |
| POST | `/api/v1/appointment_requests` | `{service_id, guest_name, guest_email, starts_at, locale}` → 201 (plus `cancelled_previous` info) / 422 |
| GET | `/api/v1/nutritionists/:id/appointment_requests?…` | Nutritionist view (filters depend on Q4) |
| PATCH | `/api/v1/nutritionists/:nid/appointment_requests/:id/accept` · `/reject` | Decisions; 404 if not theirs, 409 if not pending |

---

## 4. Features (build order). Each feature is grilled before it's built.

### F0 — Project skeleton & tooling

**Task list: [`docs/features/F0-skeleton.md`](features/F0-skeleton.md).** Scope rule: F0 only adds what a React app and a Rails API need to talk to each other; anything a later feature needs (Sidekiq, Redis, letter_opener_web, FactoryBot, shoulda-matchers, SimpleCov, MSW) arrives with that feature.

Built in sub-steps: F0.1 Rails API runs → F0.2 React app runs (static hello) → F0.3 connect them (`GET /api/v1/health`, rack-cors, `VITE_API_URL`) → F0.4 Tailwind v4 → F0.5 Docker (`db`, `api`, `frontend`). CI arrives with each app: the backend workflow in F0.1, the frontend workflow in F0.2.

**AC:** `docker compose up` shows the hello page with "API: ok", and both CI workflows are green.

> **Next:** after F0, F1–F12 are to be reworked into use-case features (Search, Request appointment, Answer request), each built in thin vertical sub-steps, in a separate grilling.

### F1 — Data model & seeds

Migrations as in §3, plus validations and associations.

Seeds: about 15 nutritionists, about 10 locations across about 8 Portuguese cities (Braga, Porto, Lisboa, Coimbra, Leiria, Faro, Aveiro, Guimarães), with some locations **shared by several services**. Each nutritionist has 1–4 services with varied names (First appointment, Follow-up, Sports nutrition…), prices and durations, plus a few pending/accepted requests so the nutritionist page isn't empty. Lat/lng are hard-coded.

**Edge cases:** idempotent seeds; no network calls.

**AC:** `db:seed` runs twice without duplicates; every service has a location with coordinates.

### F2 — Search (name / service) with distance ordering

`NutritionistSearch.new(q:, origin:).call`. The term matches the nutritionist's name **or** any service name, ignoring case and accents. A nutritionist's distance is the **minimum distance among their matching services' locations** (if only the name matched: the minimum over all their services). Ordered by distance ascending, then by name; **5 per page**.

**Edge cases:** an empty `q` returns everyone; accents; no duplicates when both the name and a service match; escaping `%` and `_`; a nutritionist with no services is found by name and sorted last; a page out of range returns an empty list.

**AC:** "follow" returns only nutritionists with a matching service, nearest first.

### F3 — Location resolution

`Geo::ResolveOrigin.call(input)` → `{name, lat, lng, fallback}`. Blank, not found in Portugal, or a Nominatim error/timeout → **Braga** (fixed coordinates, no API call, never a 500). Cached for 30 days.

**Edge cases:** whitespace input; a foreign city → fallback; typos; the rate limit (cache plus a custom User-Agent).

**AC:** the UI shows "Showing results near Braga" on fallback; request specs use Geocoder's test lookup.

*Optional:* the crosshair icon uses browser geolocation → sends lat/lng.

### F4 — Search page UI (match mockup 1)

Uses the **colour tokens in §6**. Header: wordmark on the left; "Are you a nutrition professional? Get to know our software →" → `/nutritionists`. The search row has the name/service input, the location input with a crosshair, and an orange **Search** button. Cards: avatar, green name, "Dietitian • 2963N", a location block (pin, location name/address, city), a **service dropdown** with the price for the selected service, the **Schedule appointment** and **Website** (placeholder) buttons, and numbered pagination. *(The "FOLLOW-UP" pill is dropped: nothing explains it.)*

States: loading skeletons, empty, error with a retry.

**Edge cases:** the URL holds the state (`?q=&location=&page=`); Enter submits; truncation; locale-aware prices; responsive.

**AC:** a side-by-side comparison with the mockup at 1280px; the URL round-trips the search.

### F5 — Schedule appointment modal & create request

The modal opens from a card with the selected service preselected. Fields: name, email, date and time (**UX per Q3**). Success state: "Request sent…", plus a **warning if a previous pending request was cancelled** (Q1).

Backend `AppointmentRequests::Create`: in a transaction (with the race protection per Q-D), cancel the guest's existing pending request(s) → insert the new one.

**Validations:** name required (≤ 100 characters); email valid and normalised; `starts_at` in the future (plus the Q3 rules); the service exists; `ends_at` = start + duration; slot rule per Q-G.

**Edge cases:** double submit; the same guest with the same or another nutritionist; earlier accepted requests don't block a new one; email casing; the modal's Escape, overlay click and focus trap; values kept after a 422.

**AC:** only one pending request per email afterwards; 422 errors are shown inline and translated.

### F7 — Accept / reject logic *(before F6)*

`Accept`: in a transaction, lock the nutritionist row → verify the request is `pending` and belongs to that nutritionist → set `accepted` and `answered_at` → **auto-reject the other overlapping pending requests** for that nutritionist → after commit, enqueue a notify job for **each** answered request (the accepted one and every auto-rejected one).

`Reject`: pending → rejected → enqueue the notify job.

**Edge cases:** adjacent ranges don't overlap (`[)`); concurrent accepts → 409; not pending → 409; another nutritionist's request → 404; cancelled requests are never touched; a rollback enqueues nothing.

**AC:** service and request specs cover overlap, adjacency, other nutritionists, permissions and the auto-rejected email jobs.

### F6 — Nutritionist pages (match mockup 2, React)

`/nutritionists`: an impersonation picker (a list of seeded nutritionists → go to their requests). `/nutritionists/:id/requests`: the mockup's panel ("Pending Requests", carousel arrows, 3 cards per view, share/history icons); the **view model per Q4**. Each card shows guest initials, name, service, the date ("21st December 2025", localized), the time and **Answer request** → accept/reject.

**Edge cases:** empty; a 409 → toast and refetch; overlapping cards disappear after an accept.

**AC:** accept/reject updates without a reload; overlaps vanish.

### F8 — Email notifications

`NotifyGuestJob` (Sidekiq, retries) → `AppointmentRequestMailer#accepted/#rejected` (HTML and text, in the request's `locale`, with the nutritionist, service, location and date/time). Idempotency per Q-E. Dev: `/letter_opener` and `/sidekiq`.

**AC:** mailer specs in EN and PT; job specs: sends once, skips if already notified, retries on failure.

### F9 — i18n (EN/PT)

Language selector per Q-J; detection via `?lng` → localStorage → the browser. The request's `locale` is stored, so emails match the guest's language. Dates and prices use `Intl`.

**AC:** every UI string is translated; a CI check finds no missing keys.

### F10 — Elasticsearch adapter (extra mile)

Searchkick on the same `NutritionistSearch` interface, switched by `SEARCH_BACKEND` (default postgres).

**AC:** the same request specs pass against both backends.

### F11 — README & polish

Setup, run, test, seeds, the decision log (§1–2), assumptions, screenshots, and what would come next.

### F12 — Online services (extra mile, only if time is left)

`services.online` flag, `location_id` nullable when online (with a CHECK); online services are **not shown in location searches**.

---

## 5. Testing strategy

| Layer | Tool | What |
| --- | --- | --- |
| Model | RSpec + shoulda | Validations, enums, scopes, **DB constraints** hit directly |
| Query/service | RSpec | Search and ordering, Geo fallback, Create/Accept/Reject rules |
| Request (API) | RSpec request specs, in rswag format (they generate the OpenAPI docs) | Status codes, JSON shape, 404/409/422, pagination, **permission scoping** |
| Jobs/Mailer | RSpec + `Sidekiq::Testing` | Content, locale, idempotency, retries, enqueued after commit |
| Frontend | Vitest + React Testing Library + MSW | Card service switching, modal, requests list mutations, i18n |
| E2E | 2–3 Capybara system specs (Cuprite) | Search → schedule; accept → overlap disappears → email job |
| External | Geocoder `:test` lookup + `webmock` | Deterministic |

Write the tests first for the domain rules (F5, F7). Backend coverage ≥ 90% (`simplecov`). CI runs RuboCop, Brakeman, RSpec, Oxlint, Prettier and Vitest.

---

## 6. Theme / design tokens (from the mockups)

The values are approximate, read from the mockup images. Confirm them with an eyedropper on the PDF in F4, then lock them into the `@theme` block (Tailwind v4, `frontend/src/styles/theme.css`) as named tokens.

| Token | Hex | Used for |
| --- | --- | --- |
| `brand-500` | `#6CC197` | Header top bar (logo row) |
| `brand-600` | `#5AAE8A` | Header search band |
| `brand-text` | `#3FA57A` | Nutritionist name, location name, "Answer request", icons |
| `brand-tint` | `#DDF2E7` | "Website" button bg, active pagination page |
| `accent-500` | `#E0976D` | "Search" button bg |
| `accent-tint` | `#F8E1D8` | "Schedule appointment" button bg (text `accent-500`) |
| `page-bg` | `#F7F7F7` | Page background |
| `surface` | `#FFFFFF` | Cards, inputs, panels |
| `border` | `#E6E6E6` | Request cards, panel border, icon buttons |
| `ink` | `#4A4A4A` | Primary text |
| `ink-muted` | `#9B9B9B` | Meta text, placeholders |
| `skeleton` | `#EFEFEF` | Loading placeholders |

- **Typography:** Nunito Sans (light 300 / regular 400 / semibold 600). Names are about 20px regular; meta text 12–13px; the requests title about 18px light.
- **Shape:** cards with a 4px radius; search cards have a soft shadow; request cards have a border and no shadow; inputs are about 44px tall with no border and a soft shadow.
- **Icons:** lucide-react (map-pin, briefcase, banknote, calendar, clock, crosshair, chevrons, share-2, history).
- **Logo:** a heart mark plus a text wordmark in white, in the top-left of the header.
- **Requests page layout:** a white panel; the title plus an 11px subtitle; outlined square icon buttons at the top right; **3 cards per row**. Each card has a green avatar circle, name, service, green calendar/clock icons with the date and time, and a footer split by a border holding a centred "Answer request". Empty carousel slots show skeleton placeholders (reused for loading).

---

## 7. Milestones

1. F0 + F1 (skeleton, schema, seeds)
2. F2 + F3 (search backend + geo)
3. F5 + F7 backend (create, accept/reject; F7 before F6)
4. F4 + F5 UI (search page and modal)
5. F6 nutritionist pages (picker plus requests)
6. F8 email job + Sidekiq
7. F11 README → **submittable**
8. F9 i18n, F10 Elasticsearch, F12 online services (time permitting)

## 8. Verification (end-to-end)

- Start the app per the README → `http://localhost:5173` (API on :3000)
- Search "follow" with location empty → the "near Braga" banner shows, results are sorted by distance; with "Lisboa" → the order changes; 5 per page
- Schedule as `test@example.com` twice → the second success message warns about the cancelled request; only one pending request exists
- `/nutritionists` → pick a nutritionist → accept one of two overlapping requests → the other disappears; `/letter_opener` shows both emails; the job doesn't resend on a retry
- Switch to PT → the UI and new emails are in Portuguese
- `bundle exec rspec && npm test` and CI are green
