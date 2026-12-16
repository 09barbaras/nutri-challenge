# F4 — Polish & E2E

Status: **planned** · One branch and PR per sub-step: `f4.1-patient-rename`,
`f4.2-email-job-notes`, `f4.3-accept-page-test`, `f4.4-design-tweaks`,
`f4.5-e2e`, `f4.6-readme`, `f4.7-plan-review`, each branched from `main`
after the previous one is merged. **Tests first** for any behaviour change.

## Goal

The challenge is **ready to submit** at the end of F4, and every merge
after it keeps it so: `docker compose up` works from a fresh clone, the
README is current, CI (backend, frontend, E2E) is green, and nothing
half-built shows in the UI.

**Acceptance criteria**

- The two E2E flows pass in CI against `docker compose up`.
- The README's steps work from a fresh clone.
- No "guest" left in the code (the brief's word; this project says patient).
- `docs/PLAN.md` and the feature docs match what was built.

## Decisions (from the F4 grilling)

| # | Decision |
| --- | --- |
| Design tweaks | From the user's list plus an audit against the mockups at 1280px and 375px. **In:** search card in 3 columns; request card spacing; D, E, F (see F4.4). **Out:** the location input and crosshair (F5); the requests title size and request card name size stay as they are |
| Rename | Backend: every "guest" → "patient", the seed emails included (`seed-guest-N` → `seed-patient-N`). Frontend: comments and test names → "patient", except `Pagination.jsx` → "user" (whoever is browsing). No README note: only the user's local DB needs `bin/setup --reset` |
| Known gaps from F3.5 | `backend/config/sidekiq.yml` deleted (it only repeated Sidekiq's defaults); the job keeps `sidekiq_options retry: 5` (last try ~7 min after the first failure). An outer transaction around Accept/Reject wouldn't hold back the email jobs: **documented**, not fixed (a comment where the jobs are enqueued, a line in README's known limitations). Accept gets a page-level Vitest test |
| README | Short, details linked to `docs/PLAN.md` and the feature docs. Order: what it is (one plain paragraph) → screenshots of both pages → stack → prerequisites → setup and run (Docker, or the API locally: `rails s` + Sidekiq in Docker or out) → the essence of the development flow → testing strategy and how to test → top-level product decisions (email content, no request for a taken slot, no answer to a past request…) and known limitations and trade-offs, linking to the plans |
| E2E | Playwright in `frontend/e2e/`, Chromium only, against the real `docker compose up --build` (Playwright on the host / CI runner, :5173). A `globalSetup` runs `docker compose exec api bin/rails db:reset` before each run. Own workflow `.github/workflows/e2e.yml` on every PR |
| Submission | A public Git repo (the brief). `CLAUDE.md` and `docs/features/` stay visible; the brief PDF stays git-ignored |

## Still open

Nothing.

---

## F4.1 — Patient rename

| # | Task | Files |
| --- | --- | --- |
| 1.1 | Backend: "guest" → "patient" in code, comments, specs and Swagger; seed emails `seed-patient-N` (seeds spec updated). rubocop, brakeman, rspec green | `backend/app/queries/nutritionist_search.rb`, `backend/app/services/appointment_requests/{create,slot_rules}.rb`, `backend/db/seeds.rb`, `backend/spec/**`, `backend/swagger/v1/swagger.yaml` |
| 1.2 | Frontend: comments and test names → "patient"; `Pagination.jsx` → "user". lint, format, tests green | `frontend/src/components/*`, `frontend/src/components/__tests__/*`, `frontend/src/utils/{lisbonTime,slots}.js` |

**Check it yourself:** `git grep -i guest -- backend frontend` → nothing;
`bin/setup --reset` → `/nutritionists` still shows the pending counts.

## F4.2 — Email job notes

| # | Task | Files |
| --- | --- | --- |
| 2.1 | Delete `config/sidekiq.yml`; check Sidekiq still starts with one `default` queue | `backend/config/sidekiq.yml` |
| 2.2 | Comment where the jobs are enqueued: they're enqueued after the service's own commit, so an outer transaction around Accept/Reject wouldn't hold them back | `backend/app/services/appointment_requests/answer.rb` |

**Check it yourself:** `bundle exec sidekiq` starts; accept a request →
the email appears at `/letter_opener`.

## F4.3 — Accept page test

| # | Task | Files |
| --- | --- | --- |
| 3.1 | Vitest + MSW on the requests page: open a request of an overlapping group → the warning → **Accept** → the overlapping cards vanish, the back-to-back one stays, toast "Request accepted · 2 overlapping requests rejected" | `frontend/src/pages/__tests__/NutritionistRequestsPage.test.jsx`, `frontend/src/test/**` |

**Check it yourself:** `npm test -- NutritionistRequestsPage` → green.

## F4.4 — Design tweaks

| # | Task | Files |
| --- | --- | --- |
| 4.1 | Search card in 3 columns (avatar + name · location · service + price + buttons) so the service dropdown no longer drops below the buttons; on mobile the buttons move to the bottom of the card | `frontend/src/components/NutritionistCard.jsx`, `…/__tests__/*` |
| 4.2 | Request card: more space between name/service and date/time | `frontend/src/components/RequestCard.jsx` |
| 4.3 | (D) Mobile header: the professional link no longer wraps beside the logo | `frontend/src/components/Header.jsx` |
| 4.4 | (E) Mobile requests panel: the arrow buttons sit under the title instead of squeezing it | `frontend/src/pages/NutritionistRequestsPage.jsx` |
| 4.5 | (F) Service dropdown: the chevron sits at the same distance on every card | `frontend/src/components/ServiceSelect.jsx` |

**Check it yourself:** `http://localhost:5173` and
`/nutritionists/:id/requests` at 1280px and 375px; screenshots before and
after in the PR.

## F4.5 — E2E

| # | Task | Files |
| --- | --- | --- |
| 5.1 | Playwright (Chromium) + config pointing at :5173; `globalSetup` resets the DB through compose | `frontend/package.json`, `frontend/playwright.config.js`, `frontend/e2e/global-setup.js` |
| 5.2 | Flow 1: search "follow" → **Schedule appointment** → fill in the form → "Request sent to …" | `frontend/e2e/schedule.spec.js` |
| 5.3 | Flow 2: picker → João Ferreira → accept one of the 10:00 group → the overlapping cards vanish, the back-to-back pair stays → `/letter_opener` shows 1 confirmed + 2 declined (waits for Sidekiq) | `frontend/e2e/answer.spec.js` |
| 5.4 | CI: `docker compose up --build -d`, wait for health, run Playwright, upload the report on failure | `.github/workflows/e2e.yml` |

**Check it yourself:** `docker compose up --build` → in `frontend/`,
`npx playwright test` → 2 passed; the e2e workflow green on the PR.

## F4.6 — README

| # | Task | Files |
| --- | --- | --- |
| 6.1 | Screenshots of the search page and the requests page (after F4.4) | `docs/screenshots/*` |
| 6.2 | Rewrite in the agreed order; details linked to the plans; E2E in "how to test"; known limitations include the outer-transaction note | `README.md` |

**Check it yourself:** read it top to bottom on GitHub; follow its steps
from a fresh clone.

## F4.7 — Plan review

| # | Task | Files |
| --- | --- | --- |
| 7.1 | `PLAN.md` and every feature doc reviewed against what was built: statuses, milestones, §5 testing (Playwright), §8 verification, "guest" → "patient" where it describes this project; F4 marked done | `docs/PLAN.md`, `docs/features/*`, `README.md` (Status) |

**Check it yourself:** every ✅ in the plan matches a merged PR.

---

## Done when

- [ ] Every F4.x check above passes and is shown with its output
- [ ] Backend, frontend and e2e workflows green on every sub-step PR
- [ ] F4.1–F4.7 PRs merged to `main` with your approval
- [ ] Ready to submit: `docker compose up` from a fresh clone, README
      current, CI green, nothing half-built in the UI
