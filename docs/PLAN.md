# Nutritionist Appointments — Build Plan

## Context

This plan is for a code challenge: a web app where **patients** (the brief's *guests*) search for nutritionists (by name/service and location, sorted by distance) and request an appointment, and **nutritionists** accept or reject those requests, with the patient notified by email. Source: `docs/eng-full-stack-web-challenge-appointment-requests-.pdf` (git-ignored; includes 2 reference mockups).

**Evaluation order (from the PDF):** 1. use-case coverage → 2. **design accuracy against the mockups** → 3. database design → 4. code quality. The plan prioritises in that order.

The work starts from an empty folder. **Process:** this master plan is approved first. Then each feature is grilled and broken into small, detailed tasks (one agent per feature), and **we don't move to the next feature without the user's approval.**

---

## 1. Decisions taken

| Area | Decision | Why |
| --- | --- | --- |
| Backend | Latest Rails 8.x in API-only mode (`--skip-solid --skip-kamal --skip-thruster --skip-test`, RSpec instead of Minitest) with rack-cors, **API under `/api/v1`**, JSON serializers with **Alba** (§2b Q-I) | Clean separation, easy to test with request specs |
| Frontend | React + Vite as a standalone app in `frontend/`, fully separate from the Rails API in `backend/` (no `vite_ruby`). Same repo, but each has its own dependencies, config, Dockerfile, dev server and CI job, and they talk only over HTTP. **JavaScript (JSX)**, no TypeScript (§2b Q-A); Node 24 LTS pinned in `.nvmrc` | Behaves like two repos: either folder could move out unchanged |
| Routing (FE) | React Router (added in F1.6, when URL state first needs it): `/` (search), `*` (page not found), `/nutritionists` (**impersonation picker**), `/nutritionists/:id/requests` | Easy manual testing; the header link "Are you a nutrition professional?" → `/nutritionists` arrives with that page in F3.1, on patient pages only; the logo always links to `/` |
| Data fetching | TanStack Query | Caching and invalidation after accept/reject |
| Styling | TailwindCSS **v4** (`@tailwindcss/vite`) with the exact colour tokens in §6, declared in an `@theme` block | Extra mile and design accuracy |
| DB | PostgreSQL with **PostGIS** (`postgis/postgis` image, `activerecord-postgis-adapter`); extensions `postgis`, `pg_trgm`, `unaccent`; `btree_gist` from F3.4 (Q-C); no `citext` (Q-B) | PostGIS is the industry standard for geo; a real `geography` column states "this is a place" in the schema |
| Geo | **F5, built.** **`geocoder` gem + Nominatim** (no key), `countrycodes: pt`, settlements only, Portuguese names, User-Agent overridable with `NOMINATIM_USER_AGENT`, timeout 3 s, no throttle of our own; results cached 30 days in `Rails.cache` on Redis (`:redis_cache_store`, db 1, F5.1); distance with PostGIS `ST_Distance` from the origin, per service; GiST index on `locations.coords` (F5.1). Detail: [`F5-location.md`](features/F5-location.md) | Realistic and cheap; seeds store hard-coded coordinates |
| Search | A `NutritionistSearch` query object (Postgres) behind one interface; Elasticsearch adapter later (extra mile) | Core features are never blocked on Elasticsearch |
| Jobs/Email | **Sidekiq + Redis**. Emails are sent by a dedicated background job that checks whether the email was already sent before sending, and retries on failure (detail in §2b Q-E). `letter_opener_web` in dev. Added in F3.5, not in F0; Redis is used for Sidekiq only | User requirement: idempotent, retryable |
| i18n | **F6, built.** **The whole app is translated, EN + PT, with a language dropdown in a new footer (§2b Q-J).** `react-i18next` handles every page and the modals; the API reads `Accept-Language`; `rails-i18n` covers what Rails renders (emails, API validation messages). Data (names, titles, services, clinics) is not translated | Extra mile |
| API docs | **rswag**: API request specs double as OpenAPI docs; Swagger UI at `/api-docs`. Added in F0.3 with the first `/api/v1` endpoint | Docs can't drift from the code; reviewers can explore the API in the browser |
| Pagination | `pagy`, **5 per page** (seeds give about 3 pages) | Matches the mockup's pagination |
| Infra | **Hybrid** (§2b Q-F): develop locally with Postgres (later Redis) in Docker; compose also runs the apps so reviewers only need `docker compose up` | Fast local loop; one command for reviewers |
| Time zone | `Europe/Lisbon` app-wide; API exchanges ISO-8601 with offset | Avoids off-by-one-hour bugs |

---

## 2a. Questions sent to the recruiter — answers

| # | Topic | Answer / decision |
| --- | --- | --- |
| Q1 | One pending request per patient | **Applies across all nutritionists.** **Settled in F2:** the old pending request(s) become `cancelled`, with **no email**; the success screen confirms the new request, then adds "This replaces your pending request with X (date)." |
| Q2 | Online services | **Not considered by them; the mockup is just an example. Out of core scope.** Every service has a location. *Next step, not planned (§4 Next steps):* online services, **excluded from location searches**. |
| Q3 | Free date/time vs slots | **Settled in F2:** a date (inline `@daypicker/react` calendar) plus a fixed 30-min time dropdown. Weekdays only, from 09:00, must end by 19:00, up to 6 months ahead. No availability calendar; taken slots are caught at submit (Q-G). |
| Q4 | What the nutritionist page shows | **Settled in F3:** **future pending requests only**, soonest first, 3 per page (the brief's page is "Pending Appointment Requests"). A past pending request is hidden, and answering it → 422 "This request has expired." The history icon shows "Coming soon"; an answered-requests view is a next step (§4 Next steps). |

## 2b. Technical points still open (settle in feature grilling)

| # | Point | Recommendation | Settled in |
| --- | --- | --- | --- |
| Q-A | TypeScript or JavaScript | **Settled: JavaScript (JSX).** The brief only requires a JS framework; Oxlint (the Vite template's linter) and Prettier cover code quality | F0 ✅ |
| Q-B | `citext` for emails | **Settled:** no `citext`; `patients.email` is a plain string with `normalizes :email` (strip + downcase) and a unique index | F2 ✅ |
| Q-C | `btree_gist` exclusion constraint (no overlapping *accepted* requests at DB level) | **Settled:** added as a safety net behind Accept's lock; a violation → 409 "This time was just taken." | F3.4 ✅ |
| Q-D | Race on create (same email, two submissions at once) | **Settled:** a Postgres advisory lock on the normalised email (`pg_advisory_xact_lock`) at the start of the transaction, then find or create the patient; the partial unique index is a safety net → 409 | F2.5 ✅ |
| Q-E | Email idempotency | **Settled:** `NotifyPatientJob` reloads the request → skips if `notified_at` is set → `deliver_now` → sets `notified_at`. **No row lock** (retries never overlap; a lock wouldn't stop the sent-then-crashed duplicate). 5 retries, enqueued after commit. At-least-once **once queued** is the accepted trade-off: if Redis is down when a request is answered, the answer is saved and the job is logged and dropped, not retried (README Known limitations) | F3.5 ✅ |
| Q-F | Rails in Docker or locally | **Settled: hybrid.** Develop locally with Postgres in Docker; compose also runs `api` and `frontend` (and later `redis`/`sidekiq`) so reviewers can just run `docker compose up` | F0 ✅ |
| Q-G | Request for a slot already accepted | **Settled:** 422 "This time is no longer available" on overlap (`[)`) with an accepted request; pending overlaps allowed. `Create` locks the nutritionist `FOR SHARE` so it can't race `Accept`'s `FOR UPDATE` | F2.6 ✅ |
| Q-H | Permission scoping | **Settled:** accept/reject act as the nutritionist in `X-Nutritionist-Id` (a sign-in stand-in) and look the request up through them. Order: 401 no nutritionist → 404 (missing or not theirs) → 409 already answered → 422 expired → 200; covered by request specs | F3 ✅ |
| Q-I | JSON serialization approach | **Settled: Alba.** Clean DSL for the nested nutritionist → services → location shape and computed fields like `distance_km` | F1 ✅ |
| Q-J | Language selector: placement and form | **Settled:** a native dropdown (*English* / *Português*) in a new minimal footer on every page; detection `?lng` → localStorage → browser, fallback English | F6 |

---

## 3. Architecture

```
backend/                   Rails API-only app (own Gemfile, Dockerfile, CI job)
  app/models/              nutritionist, location, service, patient, appointment_request
  app/queries/             nutritionist_search.rb  (+ search/elastic_adapter.rb later)
  app/services/            appointment_requests/create.rb, slot_rules.rb, answer.rb, accept.rb, reject.rb
  app/services/            geo/resolve_origin.rb   (F5: query string → lat/lng, falls back to Braga)
  app/jobs/                appointment_requests/notify_patient_job.rb
  app/controllers/api/v1   health_controller, nutritionists_controller (index), appointment_requests_controller (create),
                           nutritionists/picker_controller (index),
                           nutritionists/appointment_requests_controller (index, accept, reject)
  app/mailers/             appointment_request_mailer (accepted, rejected); localized in F6
  spec/                    models, queries, services, jobs, requests, mailers
frontend/                  Vite + React app (own package.json, Dockerfile, CI job)
  src/                     pages/, components/, api/ (client; base URL from VITE_API_URL), utils/, styles/ (i18n/ in F6)
  src/**/*.test.js(x)      Vitest + React Testing Library + MSW, beside the file they test (F8.3)
  e2e/                     Playwright end-to-end tests against the running stack (F4.8)
docker-compose.yml         db, redis, api, sidekiq, frontend
```

The two apps share nothing but the HTTP contract in the API table below: no shared code, build or dev server. The backend allows the frontend's origin via CORS.

The logic lives in **service objects**, which wrap a transaction and return a result. Controllers stay thin, and the models hold validations, scopes and state.

### Data model

```
nutritionists        id, name, title ("Dietitian"), license_number ("2963N"), avatar_url, timestamps
                     UNIQUE license_number (natural key, NOT NULL)
                     idx: trigram on unaccent(name)

locations            id, name (optional, e.g. clinic name), address, city,
                     coords:geography(Point,4326) NOT NULL, timestamps
                     UNIQUE (address, city)

services             id, nutritionist_id FK, location_id FK, name,
                     price_cents:int, currency default 'EUR', duration_minutes:int, timestamps
                     CHECK duration_minutes > 0, CHECK price_cents >= 0
                     UNIQUE (nutritionist_id, name)
                     UNIQUE (id, nutritionist_id)                          ← target of the requests' composite FK (F4.4)
                     idx: trigram on unaccent(name), nutritionist_id, location_id

patients             id, name, email, timestamps
                     UNIQUE email (stored normalised: strip + downcase)

appointment_requests id, patient_id FK, nutritionist_id FK, service_id FK,
                     starts_at:timestamptz, ends_at:timestamptz,
                     status Postgres enum (pending|accepted|rejected|cancelled),
                     answered_at, notified_at, locale, timestamps          (locale: F6)
                     FK (service_id, nutritionist_id) → services (id, nutritionist_id)   ← F4.4
                     CHECK ends_at > starts_at
                     CHECK answered_at set exactly when accepted or rejected   ← F4.4
                     CHECK locale IN ('en','pt'), default 'en'              ← F6.2
                     UNIQUE INDEX (patient_id) WHERE status='pending'       ← one pending per patient, DB-enforced
                     EXCLUDE USING gist (nutritionist_id WITH =, tstzrange(starts_at,ends_at,'[)') WITH &&)
                          WHERE status='accepted'                           ← Q-C, btree_gist, F3.4
                     idx: (nutritionist_id, status, starts_at)
```

Notes:

- **The FK sits on `services.location_id`**: a location (e.g. a clinic) can host several services.
- `nutritionist_id` is denormalised on `appointment_requests` because the nutritionist page and the overlap rule both query by it. A validation and a composite FK (F4.4) ensure it matches `service.nutritionist_id`.
- Every timestamp is `timestamptz` (F4.4).
- The card's **service dropdown** switches the price and the location shown.
- There is no `website_url`: the "Website" button is the non-functional "Personal Page" placeholder.
- **The brief's guests are `patients`** (found or created by email; the name is updated to the newest one typed), so patient login can come later without a data change.
- **Auto-rejected requests also get the "rejected" email.** Cancelled ones (Q1) get none.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/nutritionists?q=&page=` | Search, nearest to Braga first. Returns nutritionists with services and locations, and `meta: {page, pages, count, series}`. F5.1 adds `location=` (F5.3: `lat=&lng=`), `meta.origin` (`{query, name, fallback}`) and `distance_km` on each service (`null` when the origin is Braga) |
| GET | `/api/v1/nutritionists/picker` | Only for picking a nutritionist to impersonate: all nutritionists by name, with their future `pending_count` |
| POST | `/api/v1/appointment_requests` | `{service_id, starts_at, patient: {name, email}}` → 201 (plus `replaced: {nutritionist_name, starts_at}` or `null`) / 422 / 409 |
| GET | `/api/v1/appointment_requests?page=` + `X-Nutritionist-Id` | Nutritionist view (the header stands in for sign-in): future pending, soonest first, 3 per page, each with `overlapping_pending_count`; top-level `nutritionist`; 401 for a missing or unknown nutritionist |
| PATCH | `/api/v1/appointment_requests/:id/accept` · `/reject` + `X-Nutritionist-Id` | Decisions: 401 if no nutritionist → 404 if missing or not theirs → 409 if already answered → 422 if expired → 200 (Accept adds `auto_rejected_ids`) |

---

## 4. Features (build order)

Each feature is one use case, grilled before it's built. **At the end of F4 the challenge is ready to submit, and every merge after that keeps it ready to submit**: `docker compose up` works, the README is current, CI (including E2E) is green, and nothing half-built shows in the UI. It ships in thin vertical sub-steps: each one is a small, working, styled piece (backend + frontend + tests) in its own PR. A sub-step adds only the tables, seeds and gems it needs. **The README is updated in every sub-step** that changes setup, running or behaviour; there is no separate README feature.

### F0 — Project skeleton & tooling ✅

**Task list: [`docs/features/F0-skeleton.md`](features/F0-skeleton.md).** Scope rule: F0 only adds what a React app and a Rails API need to talk to each other; anything a later feature needs (Sidekiq, Redis, letter_opener_web, FactoryBot, shoulda-matchers, SimpleCov, MSW) arrives with that feature.

Built in sub-steps: F0.1 Rails API runs [#2](https://github.com/09barbaras/nutri-challenge/pull/2) → F0.2 React app runs (static hello) [#3](https://github.com/09barbaras/nutri-challenge/pull/3) → F0.3 connect them (`GET /api/v1/health`, rack-cors, `VITE_API_URL`) [#4](https://github.com/09barbaras/nutri-challenge/pull/4) → F0.4 Tailwind v4 [#5](https://github.com/09barbaras/nutri-challenge/pull/5) → F0.5 Docker (`db`, `api`, `frontend`) [#6](https://github.com/09barbaras/nutri-challenge/pull/6). CI arrives with each app: the backend workflow in F0.1, the frontend workflow in F0.2.

**AC:** `docker compose up` shows the hello page with "API: ok", and both CI workflows are green.

### F1 — Search (match mockup 1) ✅

A patient finds nutritionists by name/service and location, nearest first. F1 (F1.1–F1.8) sorts from Braga; the location input and crosshair (were F1.9, F1.10) moved to **F5**.

**Task list and decisions: [`docs/features/F1-search.md`](features/F1-search.md).**

| Sub-step | Delivers |
| --- | --- |
| **F1.1 Layout & theme** [#10](https://github.com/09barbaras/nutri-challenge/pull/10) | §6 tokens in `@theme` (eyedropper check), Nunito Sans (`@fontsource`), lucide-react. Header with the "Nutri" logo and the empty search band at its final height. No header link until F3.1 |
| **F1.2 Nutritionists list** [#12](https://github.com/09barbaras/nutri-challenge/pull/12) | `nutritionists` table + seeds, bundled SVG avatars, `GET /api/v1/nutritionists` (Alba), cards with avatar, name, meta and two `aria-disabled` "Coming soon" buttons; loading, empty and error states |
| **F1.3 PostGIS** [#13](https://github.com/09barbaras/nutri-challenge/pull/13) | Infra only: `postgis/postgis` image (compose + CI), adapter gem, extension, one spec |
| **F1.4 Services & locations** [#14](https://github.com/09barbaras/nutri-challenge/pull/14) | Both tables + seeds; the card shows the first service's name, price and location |
| **F1.5 Service dropdown** [#15](https://github.com/09barbaras/nutri-challenge/pull/15) | Switches the price and location shown (frontend only) |
| **F1.6 Name/service filter** [#16](https://github.com/09barbaras/nutri-challenge/pull/16) | `NutritionistSearch`, `?q=`, name input + Search button (submit only), React Router, "Page not found" |
| **F1.7 Pagination** [#17](https://github.com/09barbaras/nutri-challenge/pull/17) | Pagy, 5 per page, 7-slot series with gaps; `?page=` |
| **F1.8 Distance from Braga** [#19](https://github.com/09barbaras/nutri-challenge/pull/19) | `ST_Distance` ordering from a fixed Braga point (no input); each card's services nearest first (matching first when found only through a service) |

**Seeds** (grow with the sub-steps): about 15 nutritionists, about 10 locations across about 8 Portuguese cities (Braga, Porto, Lisboa, Coimbra, Leiria, Faro, Aveiro, Guimarães), with some locations **shared by several services**. Each nutritionist has 1–4 services with varied names (First appointment, Follow-up, Sports nutrition…), prices and durations. Coordinates are hard-coded; idempotent (keyed by `license_number`, `(address, city)`, `(nutritionist_id, name)`); no network calls.

**Search rules:** the term matches the nutritionist's name **or** any service name as a substring, ignoring case and accents (`pg_trgm`, `unaccent`); typo tolerance is left to F7. A nutritionist's distance is the **minimum distance over all their services' locations**; when they were found **only through a service name**, the minimum over the matching services' locations. Ordered by distance ascending, then by name. On each card the services come nearest first; found only through a service name, the matching ones come first, so the card opens on the service the patient searched for.

**Location rules (F5):** `Geo::ResolveOrigin` → `Geo::Origin(query, name, lat, lng, fallback)`. Only Portuguese settlements (cities, towns, villages, parishes) count. Blank, not found in Portugal, or a Nominatim error/timeout/429 → **Braga** (fixed coordinates, no API call, never a 500). Found and not-found results cached for 30 days; errors are not. The banner shows only when a typed location wasn't found; the distance (per service) shows only when a location was found. The crosshair (F5.3) asks the browser for the position on click only → sends lat/lng.

**Edge cases:** an empty `q` returns everyone; accents; no duplicates when both the name and a service match; escaping `%` and `_`; a nutritionist with no services is found by name and sorted last; a page out of range returns an empty list (the frontend then shows page 1, F1); typos (F7); truncation; with F5: whitespace location, a foreign city → fallback, Nominatim rate limit (cache plus a custom User-Agent); locale-aware prices; responsive. *(The mockup's "FOLLOW-UP" pill is dropped: nothing explains it.)*

**AC:** a side-by-side comparison with the mockup at 1280px (agreed differences listed in the F1 doc); the URL round-trips the search; "follow" returns only nutritionists with a matching service, nearest to Braga first; `db:seed` runs twice without duplicates. F5.1 adds: request specs use Geocoder's test lookup.

### F2 — Request appointment ✅

A patient asks for an appointment from a card. **Tests first** for the domain rules.

**Task list and decisions: [`docs/features/F2-request-appointment.md`](features/F2-request-appointment.md).**

| Sub-step | Delivers |
| --- | --- |
| **F2.1 Create API** [#21](https://github.com/09barbaras/nutri-challenge/pull/21) | Tables `patients` and `appointment_requests` (status enum, `answered_at`, `notified_at`). `POST /api/v1/appointment_requests` → 201 `pending` / 422. Grid rules checked server-side. Checked in Swagger |
| **F2.2 Modal** [#22](https://github.com/09barbaras/nutri-challenge/pull/22) | Wires the card's **Schedule appointment** button. The modal opens with the selected service fixed. Name, email, date, time (free inputs for now), all required; 422 inline; success "Request sent to …" |
| **F2.3 Day picker + time rules** [#23](https://github.com/09barbaras/nutri-challenge/pull/23) | `@daypicker/react` inline calendar (weekdays, today to 6 months) and the 30-min dropdown (from 09:00, ends by 19:00, past slots hidden) |
| **F2.4 Replace pending** [#24](https://github.com/09barbaras/nutri-challenge/pull/24) | Per Q1: the patient's pending request(s) become `cancelled` (no email); `replaced` in the 201 and "This replaces…" on the success screen. Partial unique index on `patient_id` where pending |
| **F2.5 Race protection** [#25](https://github.com/09barbaras/nutri-challenge/pull/25) | Advisory lock on the email (Q-D); index violation → 409 |
| **F2.6 Slot already accepted** [#26](https://github.com/09barbaras/nutri-challenge/pull/26) | 422 on overlap with an accepted request (Q-G); seeds add accepted requests to try it |

**Validations:** name required (≤ 100 characters); email valid and normalised (Q-B); `starts_at` on the grid (Q3); the service exists; `ends_at` = start + duration.

**Edge cases:** double submit; the same patient with the same or another nutritionist; earlier accepted requests don't block a new one; email casing; a returning patient with a new name; today with no slots left; the modal's Escape, overlay click and focus; values kept after a 422.

**AC:** only one pending request per email afterwards; 422 errors are shown inline; an accepted slot can't be requested.

### F3 — Answer request (match mockup 2) ✅

A nutritionist accepts or rejects requests; the patient gets an email. **Tests first** for the domain rules.

**Task list and decisions: [`docs/features/F3-answer-request.md`](features/F3-answer-request.md).**

| Sub-step | Delivers |
| --- | --- |
| **F3.1 Picker** [#28](https://github.com/09barbaras/nutri-challenge/pull/28) | The header link "Are you a nutrition professional? Get to know our software →" (patient pages only) → `/nutritionists`: an impersonation picker with each nutritionist's pending count, from its own `GET /api/v1/nutritionists/picker` |
| **F3.2 Requests list** [#29](https://github.com/09barbaras/nutri-challenge/pull/29) | `/nutritionists/:id/requests`: the mockup's panel, future pending only (Q4), server pages of 3 behind the arrows, cards with initials, name, service, "21st December 2025", "9:30 am"; skeleton, empty and loading states; "Viewing as … · Switch nutritionist"; history "Coming soon", no share icon. Seeds add pending requests on top of F2.6's accepted ones |
| **F3.3 Reject** [#30](https://github.com/09barbaras/nutri-challenge/pull/30) | `Reject` through `AppointmentRequest.reject_pending` (locks the answerable rows, then updates them; Accept reuses it). The nutritionist side acts as the nutritionist in `X-Nutritionist-Id` (sign-in stand-in, 401 "Unauthorized"). **Answer request** opens a modal (patient details, Reject); 404/409/422 shown in it; toast; refetch |
| **F3.4 Accept** [#31](https://github.com/09barbaras/nutri-challenge/pull/31) | `Accept`: lock the nutritionist `FOR UPDATE` (waits for `Create`'s `FOR SHARE`, F2.6) → conditional update to `accepted` → **auto-reject the other overlapping pending requests**. `btree_gist` exclusion constraint (Q-C). The modal warns how many will be rejected; overlapping cards disappear |
| **F3.5 Email the patient** [#32](https://github.com/09barbaras/nutri-challenge/pull/32) | Sidekiq + Redis (+ compose services), `NotifyPatientJob` (5 retries) → `AppointmentRequestMailer#accepted/#rejected` (HTML and text). Enqueued after commit for **each** answered request, auto-rejected ones included; cancelled ones get none. Idempotency per Q-E. Dev: `/letter_opener` and `/sidekiq` |

**Edge cases:** adjacent ranges don't overlap (`[)`); concurrent accepts → 409; Accept vs Reject on one request → one wins, the other 409; not pending → 409; past → 422; another nutritionist's request → 404 (Q-H); cancelled requests are never touched; a rollback enqueues nothing; empty list.

**AC:** accept/reject updates without a reload; overlaps vanish; specs cover overlap, adjacency, other nutritionists, permissions and the auto-rejected email jobs; job specs: sends once, skips if already notified, retries on failure. *(E2E moved to F4; history moved to Next steps.)*

### F4 — Polish & E2E (ready to submit) ✅

A chore feature. **At its end the challenge is ready to submit.**

**Task list and decisions: [`docs/features/F4-polish.md`](features/F4-polish.md).**

| Sub-step | Delivers |
| --- | --- |
| **F4.1 Patient rename** [#35](https://github.com/09barbaras/nutri-challenge/pull/35) | "guest" → "patient" in code, comments, specs, Swagger and seeds |
| **F4.2 Email job notes** [#37](https://github.com/09barbaras/nutri-challenge/pull/37) | `config/sidekiq.yml` removed; the outer-transaction limit documented where the jobs are enqueued |
| **F4.3–F4.5 Review fixes** [#38](https://github.com/09barbaras/nutri-challenge/pull/38) [#39](https://github.com/09barbaras/nutri-challenge/pull/39) [#40](https://github.com/09barbaras/nutri-challenge/pull/40) | Fixes picked from a whole-codebase review: bugs (F4.3), database integrity (F4.4), structure (F4.5) |
| **F4.6 Accept page test** [#41](https://github.com/09barbaras/nutri-challenge/pull/41) | Vitest + MSW test of accepting an overlapping request on the requests page |
| **F4.7 Design tweaks** [#42](https://github.com/09barbaras/nutri-challenge/pull/42) | Frontend design fixes from F4's grilling, plus the "Nutri" tab title and favicon |
| **F4.8 E2E** *(was F3.6)* [#43](https://github.com/09barbaras/nutri-challenge/pull/43) | Playwright in `frontend/e2e/` against the compose stack: search → schedule, and accept → overlaps vanish → emails; own CI workflow |
| **F4.9 README** [#44](https://github.com/09barbaras/nutri-challenge/pull/44) | Rewritten for reviewers: screenshots, setup, testing, product decisions, known limitations |
| **F4.10 Plan review** [#45](https://github.com/09barbaras/nutri-challenge/pull/45) | `PLAN.md` and the feature docs reviewed; what was built is marked done |

**AC:** the two E2E flows pass in CI; `docker compose up` and the README's steps work from a fresh clone; the plan matches what was built.

### F5 — Location (extra mile) ✅

Was F1.9 and F1.10. **Task list: [`docs/features/F5-location.md`](features/F5-location.md).**

| Sub-step | Delivers |
| --- | --- |
| **F5.1 Geocoding API** [#47](https://github.com/09barbaras/nutri-challenge/pull/47) | `geocoder` + Nominatim, Redis cache, `Geo::ResolveOrigin`, GiST index; `?location=`, `meta.origin`, `distance_km` per service. UI unchanged |
| **F5.2 Location input** [#48](https://github.com/09barbaras/nutri-challenge/pull/48) *(was F1.9)* | Location field, "couldn't find" banner, distance line that follows the service dropdown |
| **F5.3 Crosshair** [#49](https://github.com/09barbaras/nutri-challenge/pull/49)  *(was F1.10)* | Browser geolocation on click → `?lat=&lng=`; blocked/unavailable messages |

### F6 — i18n EN/PT (extra mile) ✅

**Task list and decisions: [`docs/features/F6-i18n.md`](features/F6-i18n.md).**

| Sub-step | Delivers |
| --- | --- |
| **F6.1 API language** [#51](https://github.com/09barbaras/nutri-challenge/pull/51) | `rails-i18n`; `Accept-Language` → `I18n.locale`; API messages and *Current location* in EN/PT; `i18n-tasks` in CI. UI unchanged |
| **F6.2 PT emails** [#53](https://github.com/09barbaras/nutri-challenge/pull/53) | `appointment_requests.locale` (CHECK, default `en`), set at create; emails sent in the request's locale; "Dr." dropped |
| **F6.3 String extraction** [#54](https://github.com/09barbaras/nutri-challenge/pull/54) | `react-i18next`; every UI string in `en.json`; formatters take a locale. UI unchanged |
| **F6.4 Portuguese** [#55](https://github.com/09barbaras/nutri-challenge/pull/55) | `pt.json`, detection, footer dropdown, `Accept-Language` from the client, `pt-PT` formats, a key-equality test, one E2E flow |

**AC:** every UI string is translated; mailer specs in EN and PT; a CI check finds no missing keys.

### F7 — Elasticsearch adapter (extra mile): not done

Searchkick on the same `NutritionistSearch` interface, switched by `SEARCH_BACKEND` (default postgres).

**AC:** the same request specs pass against both backends.

### F8 — Review fixes

Fixes and a light refactor from the backend and frontend reviews: date, search-order and "replaced" defects; backend duplication; colocated frontend tests with a file-size cap; custom hooks, a query layer and one error vocabulary. **Task list and decisions: [`docs/features/F8-review-fixes.md`](features/F8-review-fixes.md).**

| Sub-step | Delivers |
| --- | --- |
| **F8.1 Backend logic** ✅ | Impossible dates → 422; `:id` tie-break in search; a past pending request isn't reported as replaced |
| **F8.2 Backend cleanups** ✅ | Avatar URL, `ends_at`, ISO-8601 helpers; `taken?` scope; small doc and payload fixes |
| **F8.3 Colocate tests** ✅ | Tests next to their files; oxlint `max-lines` (150 / 250) |
| **F8.4 SearchBar and Toast** ✅ | Typing after *Current location*; a repeated toast keeps its 4 s; user-event |
| **F8.5 API errors** ✅ | `ApiError` + `errorMessage()`; empty 204 body |
| **F8.6 Query hooks** ✅ | `queryKeys` + five query/mutation hooks |
| **F8.7 Page param** ✅ | Strict `?page=`; `usePageParam` |
| **F8.8 Split large files** ✅ | `AppointmentModal` and the requests page split; big test files split |
| **F8.9 Folder structure** ✅ | Pages in their own folders, one component per file; shared components in `ui/` and `layout/`; API calls by resource |
| **F8.10 Answer labels, API_URL** (not done) | Distinct *Answer request* names; `API_URL` fallback in dev only |
| **F8.11 QueryState** (not done) | One pending / error / retry / empty component for the three pages; shared loading strings |
| **F8.12 Error boundary** (not done) | A translated fallback with *Reload* instead of a blank page |
| **F8.13 Lisbon time helpers** (not done) | One module for the Lisbon time zone, used by `slots` and `lisbonTime` |
| **F8.14 Final review** (not done) | Whole-repo review against the brief's criteria; approved small fixes; F8 marked done |

**AC:** every F8.x check in the task list passes; CI green on each PR.

### Next steps (not planned)

Not asked for in the brief and not planned in the time available; described here as where the project would go next.

- **History** *(was F3.7)*: the requests page's history icon shows the nutritionist's answered requests (accepted and rejected), and upcoming accepted appointments.
- **Online services** *(was F6)*: `services.online` flag, `location_id` nullable when online (with a CHECK); online services are **not shown in location searches**.

---

## 5. Testing strategy

| Layer | Tool | What |
| --- | --- | --- |
| Model | RSpec + shoulda | Validations, enums, scopes, **DB constraints** hit directly |
| Query/service | RSpec | Search and ordering, Geo fallback, Create/Accept/Reject rules |
| Request (API) | RSpec request specs, in rswag format (they generate the OpenAPI docs) | Status codes, JSON shape, 404/409/422, pagination, **permission scoping** |
| Jobs/Mailer | RSpec + `Sidekiq::Testing` | Content, idempotency, retries, enqueued after commit (in EN and PT with F6) |
| Frontend | Vitest + React Testing Library + MSW | Card service switching, modal, requests list mutations (i18n setup, PT rendering and a key-equality test with F6) |
| E2E | Playwright (Chromium) in `frontend/e2e/` against the compose stack (F4.8; Capybara can't drive the separate Vite app) | Search → schedule; accept → overlap disappears → emails |
| External | Geocoder `:test` lookup in request/query specs; `webmock` for `ResolveOrigin`'s HTTP cases; no network in specs (F5.1). E2E runs with the location blank | Deterministic |

Write the tests first for the domain rules (F2, F3). CI runs RuboCop, Brakeman and RSpec (backend workflow), Oxlint, Prettier, Vitest and the build (frontend workflow), and Playwright against `docker compose up --build` (e2e workflow). Backend coverage ≥ 90% (`simplecov`, added in F4.10; rspec fails below it).

---

## 6. Theme / design tokens (from the mockups)

Eyedroppered from mockup 1 in the challenge PDF (sRGB) in F1.1 and locked into the `@theme` block (Tailwind v4, `frontend/src/styles/theme.css`) as named tokens. The mockup's header greens (`brand-500`, `brand-600`) are a faint left-to-right gradient; the tokens are the solid centre values.

| Token | Value | Used for |
| --- | --- | --- |
| `brand-500` | `#46BA8C` | Header top bar (logo row) |
| `brand-600` | `#3CB288` | Header search band |
| `brand-text` | `#1AA380` | Nutritionist name, location name, "Answer request", icons |
| `brand-tint` | `#DDF9EF` | "Website" button bg, active pagination page |
| `accent-500` | `#E4966C` | "Search" button bg |
| `accent-tint` | `#F8E5E0` | "Schedule appointment" button bg (text `accent-500`) |
| `page-bg` | `#F9F9FA` | Page background |
| `surface` | `#FFFFFF` | Cards, inputs, panels |
| `border` | `#E6E6E6` | Request cards, panel border, icon buttons |
| `ink` | `#55585A` | Primary text |
| `ink-muted` | `#707B90` | Meta text |
| `placeholder` | `#C1C5CF` | Input placeholders |
| `skeleton` | `#EFEFEF` | Loading placeholders |
| `container-page` | `57rem` | Content column max width (703/775 of the mockup's width, at ~1000px) |

- **Typography:** Nunito Sans (light 300 / regular 400 / semibold 600). Names are about 20px regular; meta text 12–13px; the requests title about 18px light.
- **Shape:** cards with a 4px radius; search cards have a soft shadow; request cards have a border and no shadow; inputs are about 44px tall with no border and a soft shadow.
- **Icons:** lucide-react (map-pin, briefcase, banknote, calendar, clock, crosshair, chevrons, share-2, history).
- **Logo:** a lucide `heart` plus the "Nutri" wordmark in white, in the top-left of the header (sized like the mockup's; not the mockup's brand).
- **Requests page layout:** a white panel; the title plus an 11px subtitle; outlined square icon buttons at the top right; **3 cards per row**. Each card has a green avatar circle, name, service, green calendar/clock icons with the date and time, and a footer split by a border holding a centred "Answer request". Empty carousel slots show skeleton placeholders (reused for loading).

---

## 7. Milestones

1. F0 skeleton ✅
2. F1 Search (F1.1 → F1.8) ✅
3. F2 Request appointment (F2.1 → F2.6) ✅
4. F3 Answer request (F3.1 → F3.5) ✅
5. F4 Polish & E2E (F4.1 → F4.10) → **ready to submit** ✅; every later merge keeps it ready to submit
6. F5 location input and crosshair ✅
7. F6 i18n ✅
8. F7 Elasticsearch (extra mile): not done
9. F8 Review fixes: F8.1 → F8.9 ✅; F8.10 → F8.14 not done (see README Known limitations)
10. Next steps (not planned): history, upcoming appointments and online services

## 8. Verification (end-to-end)

- Start the app per the README → `http://localhost:5173` (API on :3000)
- Search "follow" → results sorted by distance from Braga, each card on its follow-up service; 5 per page. After F5.2: with "Lisboa" → the order changes and distances show; "Atlantis" → the "couldn't find" banner
- Schedule as `test@example.com` twice → the second success message warns about the cancelled request; only one pending request exists
- `/nutritionists` → pick João Ferreira (1847N) → accept one of the overlapping group → the other two disappear (the back-to-back one stays); `/letter_opener` shows 1 confirmed + 2 declined emails; the job doesn't resend on a retry
- After F6: footer → *Português* → the UI and new emails are in Portuguese; reload keeps it
- `bundle exec rspec && npm test`, `npm run e2e` (with the stack up) and CI are green
