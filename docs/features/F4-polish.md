# F4 — Polish & E2E

Status: **done** (F4.1–F4.10 merged) · One branch and PR per sub-step:
`f4.1-patient-rename`, `f4.2-email-job-notes`, `f4.3-review-fixes`,
`f4.4-db-integrity`, `f4.5-structure`, `f4.6-accept-page-test`,
`f4.7-design-tweaks`, `f4.8-e2e`, `f4.9-readme`, `f4.10-plan-review`,
each branched from `main` after the previous one is merged. **Tests
first** for any behaviour change.

## Goal

The challenge is **ready to submit** at the end of F4, and every merge
after it keeps it so: `docker compose up` works from a fresh clone, the
README is current, CI (backend, frontend, E2E) is green, and nothing
half-built shows in the UI.

**Acceptance criteria**

- The two E2E flows pass in CI against `docker compose up`.
- The README's steps work from a fresh clone.
- No "guest" left in the code (the brief's word; this project says patient).
- The review findings picked below are fixed.
- `docs/PLAN.md` and the feature docs match what was built.

## Decisions (from the F4 grilling)

| # | Decision |
| --- | --- |
| Design tweaks | From the user's list plus an audit against the mockups at 1280px and 375px. **In:** search card in 3 columns; request card spacing; shadow on the search input and button; D, E, F (see F4.7); later, the favicon and the "Nutri" tab title (7.7). **Out:** the location input and crosshair (F5); the requests title size and request card name size stay as they are |
| Rename | Backend: every "guest" → "patient", the seed emails included (`seed-guest-N` → `seed-patient-N`). Frontend: comments and test names → "patient", except `Pagination.jsx` → "user" (whoever is browsing). No README note: only the user's local DB needs `bin/setup --reset` |
| Known gaps from F3.5 | `backend/config/sidekiq.yml` deleted (it only repeated Sidekiq's defaults); the job keeps `sidekiq_options retry: 5` (last try ~7 min after the first failure). An outer transaction around Accept/Reject wouldn't hold back the email jobs: **documented**, not fixed (a comment where the jobs are enqueued, a line in README's known limitations). Accept gets a page-level Vitest test |
| Codebase review | After F4.1, a whole-codebase review (backend domain, API, database, frontend; four parallel reviewers) found 38 findings, 2 of them bugs. **In:** group 1 "fix now" (F4.3), group 2 "database integrity" (F4.4), group 3 "structure" (F4.5). **Out:** the 22 nice-to-haves (e.g. a compose boot in CI, which F4.8's E2E job covers; a GiST index on `locations.coords`, noted for F5 in the README instead) |
| README | Short, details linked to `docs/PLAN.md` and the feature docs. Order: what it is (one plain paragraph) → screenshots of both pages → stack → prerequisites → setup and run (Docker, or the API locally: `rails s` + Sidekiq in Docker or out) → the essence of the development flow → testing strategy and how to test → top-level product decisions (email content, no request for a taken slot, no answer to a past request…) and known limitations and trade-offs, linking to the plans |
| E2E | Playwright in `frontend/e2e/`, Chromium only, against the real `docker compose up --build` (Playwright on the host / CI runner, :5173). A `globalSetup` runs `docker compose exec api bin/rails db:seed:replant` and empties the letter_opener inbox before each run (`db:reset` can't drop the database while the api and sidekiq hold it open). Own workflow `.github/workflows/e2e.yml` on every PR |
| Submission | A public Git repo (the brief). `CLAUDE.md` and `docs/features/` stay visible; the brief PDF stays git-ignored |

## Still open

Nothing.

---

## F4.1 — Patient rename ✅ · [#35](https://github.com/09barbaras/nutri-challenge/pull/35)

| # | Task | Files |
| --- | --- | --- |
| 1.1 | Backend: "guest" → "patient" in code, comments, specs and Swagger; seed emails `seed-patient-N` (seeds spec updated). rubocop, brakeman, rspec green | `backend/app/queries/nutritionist_search.rb`, `backend/app/services/appointment_requests/{create,slot_rules}.rb`, `backend/db/seeds.rb`, `backend/spec/**`, `backend/swagger/v1/swagger.yaml` |
| 1.2 | Frontend: comments and test names → "patient"; `Pagination.jsx` → "user". lint, format, tests green | `frontend/src/components/*`, `frontend/src/components/__tests__/*`, `frontend/src/utils/{lisbonTime,slots}.js` |

**Check it yourself:** `git grep -i guest -- backend frontend` → nothing;
`bin/setup --reset` → `/nutritionists` still shows the pending counts.

## F4.2 — Email job notes ✅ · [#37](https://github.com/09barbaras/nutri-challenge/pull/37)

| # | Task | Files |
| --- | --- | --- |
| 2.1 | Delete `config/sidekiq.yml`; check Sidekiq still starts with one `default` queue | `backend/config/sidekiq.yml` |
| 2.2 | Comment where the jobs are enqueued: they're enqueued after the service's own commit, so an outer transaction around Accept/Reject wouldn't hold them back | `backend/app/services/appointment_requests/answer.rb` |

**Check it yourself:** `bundle exec sidekiq` starts; accept a request →
the email appears at `/letter_opener`.

## F4.3 — Review fixes (group 1) ✅ · [#38](https://github.com/09barbaras/nutri-challenge/pull/38)

| # | Task | Files |
| --- | --- | --- |
| 3.1 | (API1, bug) Request spec first: `starts_at` as a number, boolean, array or object → 422 "is invalid", not 500. Then parse only Strings | `backend/app/services/appointment_requests/create.rb`, `backend/spec/requests/api/v1/appointment_requests_spec.rb` |
| 3.2 | (FE1, bug) Client test first: a POST 409 throws with the status and the API's `error`. Then POST goes through the shared error path (422 with `errors` → `ValidationError`), and the modal shows the 409 message | `frontend/src/api/client.js`, `frontend/src/components/AppointmentModal.jsx`, `…/__tests__/*` |
| 3.3 | (API4) The 409 for "one pending per patient" checks the constraint name Postgres reports, not the error text; a spec hits the real index | `backend/app/controllers/api/v1/appointment_requests_controller.rb`, `backend/spec/**` |
| 3.4 | (DB2) `Nutritionist has_many :services, dependent: :restrict_with_error`; `has_many :appointment_requests` on Nutritionist and Service; model specs | `backend/app/models/{nutritionist,service}.rb`, `backend/spec/models/*` |
| 3.5 | (BD1) `AppointmentRequest.accept_pending(now:)` next to `reject_pending`; Accept uses it. Existing specs stay green | `backend/app/models/appointment_request.rb`, `backend/app/services/appointment_requests/accept.rb`, `backend/spec/models/appointment_request_spec.rb` |
| 3.6 | (API3, BD3, BD5, FE3) Remove the unused `rescue_from RecordNotFound`; remove the concurrency example that fakes Accept (covered by the real one in `accept_concurrency_spec.rb`); stale F1.8/F1.9 references → F5.1/F5.2 | `backend/app/controllers/application_controller.rb`, `backend/spec/services/appointment_requests/create_concurrency_spec.rb`, `backend/app/queries/nutritionist_search.rb`, `frontend/src/pages/SearchPage.jsx`, `frontend/src/components/SearchBar.jsx` |
| 3.7 | (FE2) The disabled pagination arrow is announced as unavailable: a disabled `<button>` (oxlint rejects a link without `href`); test by role and accessible name | `frontend/src/components/PageArrow.jsx`, `…/__tests__/*` |
| 3.8 | (API7) CORS preflight spec: OPTIONS for PATCH with `X-Nutritionist-Id` and for a JSON POST → the allowed methods and headers | `backend/spec/requests/cors_spec.rb` |
| 3.9 | (Found in F4.2) Compose seeding race: `api` and `sidekiq` shared the entrypoint, so both prepared and seeded the database at once and one could exit on a duplicate seed row. Only `api` prepares and seeds; it gets a healthcheck, and `sidekiq` skips the entrypoint and waits for a healthy `api` | `docker-compose.yml` |

**Check it yourself:** in Swagger, POST a request with `"starts_at": 123`
→ 422; the full backend and frontend checks green; `docker compose up
--build` from an empty volume → every container stays up.

## F4.4 — DB integrity (group 2) ✅ · [#39](https://github.com/09barbaras/nutri-challenge/pull/39)

| # | Task | Files |
| --- | --- | --- |
| 4.1 | (DB1) Model spec first (a request whose nutritionist doesn't match its service is refused by the DB). Then UNIQUE `(id, nutritionist_id)` on services and a composite FK `(service_id, nutritionist_id)` → services | `backend/db/migrate/*`, `backend/db/structure.sql`, `backend/spec/models/appointment_request_spec.rb` |
| 4.2 | (DB3) Spec first, then `CHECK` that `answered_at` is set exactly when the status is accepted or rejected | `backend/db/migrate/*`, `backend/db/structure.sql`, `backend/spec/models/appointment_request_spec.rb` |
| 4.3 | (DB5) The `overlapping` scope uses `tstzrange(starts_at, ends_at, '[)') && tstzrange(?, ?, '[)')`, the exclusion constraint's own rule. Existing overlap and adjacency specs stay green | `backend/app/models/appointment_request.rb` |
| 4.4 | (DB4) `timestamptz` for every `created_at`/`updated_at` (adapter `datetime_type` + a migration) | `backend/config/initializers/*`, `backend/db/migrate/*`, `backend/db/structure.sql` |

**Check it yourself:** `backend/db/structure.sql` shows the new FK and
CHECK and no `timestamp without time zone`; `bin/setup --reset` works.

## F4.5 — Structure (group 3) ✅ · [#40](https://github.com/09barbaras/nutri-challenge/pull/40)

| # | Task | Files |
| --- | --- | --- |
| 5.1 | (FE4) Tests first, then a pure `formErrors(error)` → `{ fields, general }`; `Field`/`FieldError` in their own module; `AppointmentModal` uses them | `frontend/src/utils/formErrors.js`, `frontend/src/components/{AppointmentModal,Field}.jsx`, `…/__tests__/*` |
| 5.2 | (BD2) One `Answer::Result(:appointment_request, :auto_rejected_ids, :error)` for Accept and Reject | `backend/app/services/appointment_requests/{answer,accept,reject}.rb`, `backend/spec/services/**` |
| 5.3 | (BD4) One concurrency spec helper (pause the first thread, truncate after) used by the three concurrency specs | `backend/spec/support/concurrency.rb`, `backend/spec/services/appointment_requests/*_spec.rb` |
| 5.4 | (FE6) A `Button` component with variants, replacing the copied orange button classes | `frontend/src/components/Button.jsx`, the components and pages that use it, `…/__tests__/*` |

**Check it yourself:** the full backend and frontend checks green; the
modal, the answer modal and the search band look the same as before.

## F4.6 — Accept page test ✅ · [#41](https://github.com/09barbaras/nutri-challenge/pull/41)

| # | Task | Files |
| --- | --- | --- |
| 6.1 | Vitest + MSW on the requests page: open a request of an overlapping group → the warning → **Accept** → the overlapping cards vanish, the back-to-back one stays, toast "Request accepted · 2 overlapping requests rejected" | `frontend/src/pages/__tests__/NutritionistRequestsPage.test.jsx`, `frontend/src/test/**` |

**Check it yourself:** `npm test -- NutritionistRequestsPage` → green.

## F4.7 — Design tweaks ✅ · [#42](https://github.com/09barbaras/nutri-challenge/pull/42)

| # | Task | Files |
| --- | --- | --- |
| 7.1 | Search card in 3 columns (avatar · info · buttons); the info column keeps its look (name and title, then location beside service and price), so the service dropdown no longer drops below the buttons; on mobile the buttons move to the bottom of the card | `frontend/src/components/NutritionistCard.jsx`, `…/__tests__/*` |
| 7.2 | Request card: more space between name/service and date/time | `frontend/src/components/RequestCard.jsx` |
| 7.3 | Search band: soft shadow on the search input and the Search button (PLAN §6 "inputs … with a soft shadow") | `frontend/src/components/SearchBar.jsx` |
| 7.4 | (D) Mobile header: the professional link wraps between its two sentences, never inside one | `frontend/src/components/Header.jsx` |
| 7.5 | (E) Mobile requests panel: the arrow buttons sit under the title instead of squeezing it | `frontend/src/pages/NutritionistRequestsPage.jsx` |
| 7.6 | (F) Service dropdown: the chevron sits at the same distance on every card | `frontend/src/components/ServiceSelect.jsx` |
| 7.7 | (Added after the grilling) The tab says "Nutri" and the favicon is the header's white heart on the brand green, not Vite's default | `frontend/index.html`, `frontend/public/favicon.svg` |

**Check it yourself:** `http://localhost:5173` and
`/nutritionists/:id/requests` at 1280px and 375px; screenshots before and
after in the PR; the tab shows the green heart and "Nutri".

## F4.8 — E2E ✅ · [#43](https://github.com/09barbaras/nutri-challenge/pull/43)

| # | Task | Files |
| --- | --- | --- |
| 8.1 | Playwright (Chromium) + config pointing at :5173; `globalSetup` resets the DB through compose | `frontend/package.json`, `frontend/playwright.config.js`, `frontend/e2e/global-setup.js` |
| 8.2 | Flow 1: search "follow" → **Schedule appointment** → fill in the form → "Request sent to …" | `frontend/e2e/schedule.spec.js` |
| 8.3 | Flow 2: picker → João Ferreira → accept one of the 10:00 group → the overlapping cards vanish, the back-to-back pair stays → `/letter_opener` shows 1 confirmed + 2 declined (waits for Sidekiq) | `frontend/e2e/answer.spec.js` |
| 8.4 | CI: `docker compose up --build -d`, wait for health, run Playwright, upload the report on failure | `.github/workflows/e2e.yml` |

**Check it yourself:** `docker compose up --build` → in `frontend/`,
`npx playwright test` → 2 passed; the e2e workflow green on the PR.

## F4.9 — README ✅ · [#44](https://github.com/09barbaras/nutri-challenge/pull/44)

| # | Task | Files |
| --- | --- | --- |
| 9.1 | Screenshots of the search page and the requests page (after F4.7) | `docs/screenshots/*` |
| 9.2 | Rewrite in the agreed order; details linked to the plans; E2E in "how to test"; known limitations include the outer-transaction note; the database's enforced rules as a highlight | `README.md` |

**Check it yourself:** read it top to bottom on GitHub; follow its steps
from a fresh clone.

## F4.10 — Plan review ✅ · [#45](https://github.com/09barbaras/nutri-challenge/pull/45)

| # | Task | Files |
| --- | --- | --- |
| 10.1 | `PLAN.md` and every feature doc reviewed against what was built: statuses, milestones, §5 testing (Playwright), §8 verification, "guest" → "patient" where it describes this project (incl. F3's `seed-guest` line); F4 marked done | `docs/PLAN.md`, `docs/features/*`, `README.md` (Status) |
| 10.2 | (Added in review) Each merged sub-step links to its PR in `PLAN.md` §4 and its feature doc; the README's Testing section links to PLAN §5 | `docs/PLAN.md`, `docs/features/*`, `README.md` |
| 10.3 | (Added in review) SimpleCov: rspec writes `backend/coverage/` and fails below 90% (PLAN §5) | `backend/Gemfile`, `backend/spec/spec_helper.rb`, `backend/.gitignore`, `README.md` |

**Check it yourself:** every ✅ in the plan matches a merged PR; `bundle exec rspec`
in `backend/` → coverage report at `coverage/index.html`, above 90%.

---

## Done when

- [x] Every F4.x check above passes and is shown with its output
- [x] Backend, frontend and e2e workflows green on every sub-step PR (e2e from F4.8)
- [x] F4.1–F4.10 PRs merged to `main` with your approval
- [x] Ready to submit: `docker compose up` from a fresh clone, README
      current, CI green, nothing half-built in the UI
