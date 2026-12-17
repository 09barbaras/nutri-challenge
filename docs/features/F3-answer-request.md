# F3 — Answer request

Status: **done** (F3.1–F3.5 merged) · One branch and PR per sub-step:
`f3.1-picker`, `f3.2-requests-list`, `f3.3-reject`, `f3.4-accept`,
`f3.5-email`, each branched from `main` after the previous one is
merged. F3.6 E2E moved to **F4**; F3.7 History moved to **Next steps**
(not planned; see `docs/PLAN.md` §4). The README is updated in every sub-step that changes setup,
running or behaviour. **Tests first** for the domain rules (Reject,
Accept, the email job).

## Goal

A nutritionist (picked on an impersonation page, no auth) sees their
future pending requests in the mockup's panel, accepts or rejects them,
and the patient gets an email. Accepting rejects the other overlapping
pending requests.

**Acceptance criteria**

- The patient pages' header link → `/nutritionists` → pick a nutritionist
  → their pending requests, 3 per page, soonest first.
- **Answer request** opens a modal with Reject / Accept; the list
  updates without a reload, and a toast confirms the answer.
- Accepting rejects the overlapping pending requests (back-to-back ones
  stay); the modal warns how many before the click.
- Answering another nutritionist's request → 404, an answered one →
  409, a past one → 422.
- Each answered request (auto-rejected included) sends one email;
  cancelled ones never do; a retry doesn't resend.
- *(Moved to F4: two flows pass end to end in a browser.)*

## Decisions (from the F3 grilling)

| # | Decision |
| --- | --- |
| Q4 Page view | **Pending only.** The brief's page is "Pending Appointment Requests", the mockup says "Accept or reject new pending requests", and Accept/Reject only fit pending requests. Answered requests are extra mile: the **history** icon shows "Coming soon" (history is in PLAN §4 Next steps) |
| Which pending | **Future only** (`starts_at > now`), soonest first. A past pending request stays `pending` in the DB but is hidden; answering it → **422** "This request has expired." No new status, no cron |
| Carousel | **Server pages of 3** (Pagy, same `meta` as search). The ‹ › arrows go to the prev/next page, disabled at the ends. Empty slots on a page show skeleton cards. After an answer the page is fetched again |
| Mobile | Below `sm` (640px) the cards stack (`grid-cols-1 sm:grid-cols-3`); arrows still page; skeleton slots hidden |
| Answer request | Opens a native `<dialog>` modal (same pattern as F2): patient name + email, service, date, start–end time, **Reject** and **Accept**. Errors show inside it. The link keeps the card true to the mockup and prevents mis-clicks while paging |
| Picker | `/nutritionists`: avatar, name, title and "N pending" (future pending) per nutritionist, sorted by name, links to `/nutritionists/:id/requests`. **Its own endpoint** `GET /api/v1/nutritionists/picker` (name open to change in review), not the search endpoint. Its code comment and Swagger description say it only exists to pick a nutritionist to impersonate |
| Card | Initials in a green circle (no patient photos), patient name, service name, "21st December 2025", "9:30 am" (start only), all in `Europe/Lisbon` via a `formatRequestDate` helper. The capitalised month is an agreed difference from the mockup |
| Sign-in stand-in | (F3.3) The nutritionist side has no nutritionist id in its routes, as with a real sign-in: the picked nutritionist is sent as the **`X-Nutritionist-Id`** header (`CurrentNutritionist` concern; Swagger `apiKey` scheme with **Authorize**). Missing or unknown → **401** "Unauthorized". Routes: `GET /api/v1/appointment_requests`, `PATCH /api/v1/appointment_requests/:id/reject` (and `/accept`), Swagger tag **Appointment requests** |
| Q-H Errors | Checked in this order: **401** no nutritionist picked → **404** request missing or not theirs → **409** "This request was already answered." (also for a cancelled one) → **422** "This request has expired." → **200** with the request (Accept adds `auto_rejected_ids`). UI: message in the modal + refetch; 404 → "This request no longer exists." |
| Feedback | The list API adds `overlapping_pending_count` per request; the modal shows "Accepting will reject 2 overlapping requests." Every answer ends with a toast ("Request accepted · 2 overlapping requests rejected" / "Request rejected"). Custom toast, `role="status"`, gone after ~4 s |
| Q-C Constraint | **`btree_gist` exclusion constraint** on accepted requests: `EXCLUDE USING gist (nutritionist_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE (status = 'accepted')`. If it ever fires → **409** "This time was just taken." |
| Reject | (Changed in F3.3.) Find the request, check it's the nutritionist's (else 404), then `AppointmentRequest.reject_pending`: lock the answerable rows (`FOR UPDATE`, id order), `update_all` them to `rejected` + `answered_at`, return their ids. A concurrent answer is waited for and a no-longer-pending row skipped, never overwritten. Nothing rejected → reload to choose 409 / 422. Accept reuses `reject_pending` for the overlapping requests |
| Accept | One transaction: lock the nutritionist **`FOR UPDATE`** (waits for `Create`'s `FOR SHARE`, F2.6) → check the request is the nutritionist's (else 404) → accept it with a **conditional** update (`WHERE status = 'pending'`; 0 rows → reload to choose 409 / 422) → auto-reject the other pending requests that overlap with `reject_pending` (`[)`, so back-to-back stays; its ids are `auto_rejected_ids`). Nutritionist first, then request rows, same order as `Create` (no deadlocks). Cancelled requests are never touched |
| Q-E Email | `NotifyPatientJob(request_id)` on **Sidekiq**: reload → return if `notified_at` is set → `deliver_now` → `update!(notified_at:)`. **No row lock**: retries never overlap and the lock wouldn't prevent the real duplicate (sent, then crashed before saving). 5 retries with backoff, at-least-once. Enqueued **after commit**, once per answered request (auto-rejected included, cancelled never); a rollback enqueues nothing |
| Email content | Subject "Your appointment with Dr. … is confirmed" / "Your appointment request with Dr. … was declined". "Hi {name}," + decision + service, "Monday, 21st December 2025", "9:30 am – 10:30 am", location name, address, city. Rejected adds "You can request another time at {app URL}" (`FRONTEND_ORIGIN`). From `Nutri <no-reply@nutri.test>` (`MAILER_FROM`). HTML (branded, inline styles) + text. Auto-rejected patients get the same "declined" email. English until F6 (i18n) |
| Header | Every page has the logo row; the logo links to `/`. The "Are you a nutrition professional?…" link shows **only on patient pages**. The search band belongs to the search page, not the layout |
| Requests page | Above the panel: "Viewing as **{name}** · Switch nutritionist" (→ `/nutritionists`), name from the list API's top-level `nutritionist`. Empty: skeleton cards + "No pending requests", arrows disabled. Loading: skeletons. Unknown id (API 401) → "Log in to manage requests", "There is no real login here: pick a nutritionist to act as." and an **Impersonate a nutritionist** link to `/nutritionists`. **No share icon** (agreed difference from the mockup) |
| Seeds | Build on `seed-patient-1..3`'s accepted requests. New patients `seed-patient-4..N` (one pending each). **1847N**: about 7 future pending (3 pages), an overlapping group of 3, a back-to-back pair, a past pending (hidden). 2–3 other nutritionists get 1–2 pending; the rest none. No pending overlaps an accepted one, also across runs on later days. Real patient names (renamed by email on each run). Relative dates; each patient's pending request is found by patient (`AppointmentRequest.pending.find_or_initialize_by(patient:)`), so a later run moves it forward instead of adding one |
| E2E | Moved to **F4** (was F3.6): **Playwright** in `frontend/e2e/` against `docker compose up` with seeds, 2 flows, own CI job. Replaces the plan's Capybara/Cuprite |
| Redis | For Sidekiq only. `Rails.cache` stays off Redis; moving it there can come with F5.1 (geocoding) |

**Data model change** (F3.4)

```
appointment_requests  + EXCLUDE USING gist (nutritionist_id WITH =,
                          tstzrange(starts_at, ends_at, '[)') WITH &&)
                          WHERE (status = 'accepted')        (btree_gist)
```

**Edge cases:** adjacent ranges don't overlap; concurrent accepts of
overlapping requests → one 200, one 409; Accept vs Reject on the same
request → one wins, the other 409; a past pending → 422 and hidden;
another nutritionist's request → 404; cancelled requests never touched
or emailed; a rollback enqueues nothing; the last card on a page is
answered (page shifts or goes back); empty list; unknown nutritionist.

## Still open

Nothing.

---

## F3.1 — Picker · [#28](https://github.com/09barbaras/nutri-challenge/pull/28)

| # | Task | Files |
| --- | --- | --- |
| 1.1 | rswag spec first, then `GET /api/v1/nutritionists/picker`: id, name, title, avatar, `pending_count` (future pending), sorted by name, no pagination. Comment + Swagger description: only for picking a nutritionist to impersonate | `backend/spec/requests/api/v1/nutritionists_picker_spec.rb`, `backend/app/controllers/api/v1/…`, `backend/app/serializers/*`, `backend/config/routes.rb`, `backend/swagger/v1/swagger.yaml` |
| 1.2 | Tests first, then the header link "Are you a nutrition professional? Get to know our software →" on patient pages only; the logo links to `/` | `frontend/src/components/Header.jsx`, `frontend/src/App.jsx`, `…/__tests__/*` |
| 1.3 | `getNutritionistPicker()` in the client; MSW handler | `frontend/src/api/client.js`, `frontend/src/test/**` |
| 1.4 | Tests first, then `/nutritionists`: rows with avatar, name, title, "N pending", linking to `/nutritionists/:id/requests`; loading, empty and error states | `frontend/src/pages/NutritionistPickerPage.jsx`, `…/__tests__/*` |
| 1.5 | README: how to impersonate a nutritionist | `README.md` |

**Check it yourself:** `http://localhost:5173` → the header link →
`/nutritionists` lists every seeded nutritionist; `/nutritionists` has
no header link; `/api-docs` → the picker endpoint.

## F3.2 — Requests list · [#29](https://github.com/09barbaras/nutri-challenge/pull/29)

| # | Task | Files |
| --- | --- | --- |
| 2.1 | Query/model specs first, then a scope for future pending, soonest first | `backend/app/models/appointment_request.rb`, `backend/spec/models/appointment_request_spec.rb` |
| 2.2 | rswag spec first, then `GET /api/v1/nutritionists/:nutritionist_id/appointment_requests?page=`: 3 per page, each with id, patient (name, email), service name, `starts_at`, `ends_at`; top-level `nutritionist: {id, name}` + `meta` with the Pagy fields; unknown nutritionist → 404. *(Moved in F3.3 task 3.2a to `GET /api/v1/appointment_requests` + `X-Nutritionist-Id`, 401.)* | `backend/spec/requests/api/v1/nutritionists/appointment_requests_spec.rb`, `backend/app/controllers/api/v1/nutritionists/appointment_requests_controller.rb`, `backend/app/serializers/*`, `backend/config/routes.rb`, `backend/swagger/v1/swagger.yaml` |
| 2.3 | Seeds per the decision table (idempotent, no overlap with accepted) | `backend/db/seeds.rb` |
| 2.4 | Tests first, then `formatRequestDate` / time helpers ("21st December 2025", "9:30 am", Lisbon) | `frontend/src/utils/*`, `…/__tests__/*` |
| 2.5 | `getAppointmentRequests(nutritionistId, page)`; MSW handlers | `frontend/src/api/client.js`, `frontend/src/test/**` |
| 2.6 | Tests first, then `RequestCard` (initials, name, service, date, time, `aria-disabled` **Answer request**) and the skeleton card | `frontend/src/components/RequestCard.jsx`, `…/__tests__/*` |
| 2.7 | Tests first, then `/nutritionists/:id/requests`: "Viewing as … · Switch nutritionist", the panel (title, subtitle, arrows, history "Coming soon"), 3 per row stacking below `sm`, skeleton slots, empty, loading, unknown id → "Page not found" *(changed in F3.3: API 401 → "Log in to manage requests")* | `frontend/src/pages/NutritionistRequestsPage.jsx`, `frontend/src/App.jsx`, `…/__tests__/*` |
| 2.8 | README: the requests page and the seeded demo data | `README.md` |

**Check it yourself:** `bin/rails db:seed` → `/nutritionists` → 1847N
→ 3 pages of requests, soonest first, no past one; a nutritionist with
none → the empty state; at 375px the cards stack.

## F3.3 — Reject · [#30](https://github.com/09barbaras/nutri-challenge/pull/30)

| # | Task | Files |
| --- | --- | --- |
| 3.0 | Refactor (from the F3.2 review): one page-param helper (`pageFrom` + "page 1 leaves `?page=` out") shared by the search page, the requests page and the client, and one `Arrow` shared by `Pagination` and the requests panel. Existing tests stay green | `frontend/src/utils/*`, `frontend/src/components/Pagination.jsx`, `frontend/src/pages/{SearchPage,NutritionistRequestsPage}.jsx`, `frontend/src/api/client.js`, `…/__tests__/*` |
| 3.1 | Service specs first (pending → rejected + `answered_at`; another nutritionist's → not found; answered → conflict; past → expired; cancelled untouched; concurrent rejects → one wins), then `AppointmentRequests::Reject` on top of `AppointmentRequest.reject_pending` (rows locked, see the Reject decision) | `backend/app/services/appointment_requests/reject.rb`, `backend/spec/services/appointment_requests/reject_spec.rb` |
| 3.2 | rswag spec first, then `PATCH …/:id/reject` → 200 / 404 / 409 / 422; swaggerize | `backend/spec/requests/api/v1/nutritionists/appointment_requests_spec.rb`, `backend/app/controllers/api/v1/nutritionists/appointment_requests_controller.rb`, `backend/config/routes.rb`, `backend/swagger/v1/swagger.yaml` |
| 3.2a | Simulate sign-in: `X-Nutritionist-Id` header (`CurrentNutritionist`, 401), routes without the nutritionist id (`GET /api/v1/appointment_requests`, `PATCH /api/v1/appointment_requests/:id/reject`), Swagger tag **Appointment requests** + Authorize; client sends the header; page shows "Log in to manage requests" on 401 | `backend/app/controllers/concerns/current_nutritionist.rb`, `backend/app/controllers/api/v1/nutritionists/appointment_requests_controller.rb`, `backend/config/routes.rb`, `backend/spec/**`, `backend/swagger/v1/swagger.yaml`, `frontend/src/api/client.js`, `frontend/src/pages/NutritionistRequestsPage.jsx`, `frontend/src/test/**`, `…/__tests__/*` |
| 3.3 | `rejectAppointmentRequest()`; MSW handlers | `frontend/src/api/client.js`, `frontend/src/test/**` |
| 3.4 | Tests first, then the `Toast` component | `frontend/src/components/Toast.jsx`, `…/__tests__/*` |
| 3.5 | Tests first, then `AnswerRequestModal` (patient name + email, service, date, start–end, Reject; Accept disabled until F3.4), **Answer request** enabled; 404/409/422 messages in the modal; refetch and toast on success | `frontend/src/components/AnswerRequestModal.jsx`, `frontend/src/components/RequestCard.jsx`, `frontend/src/pages/NutritionistRequestsPage.jsx`, `…/__tests__/*` |

**Check it yourself:** open a request → **Reject** → the card leaves,
toast "Request rejected"; `/api-docs` → reject another nutritionist's
request → 404, the same one again → 409.

## F3.4 — Accept · [#31](https://github.com/09barbaras/nutri-challenge/pull/31)

| # | Task | Files |
| --- | --- | --- |
| 4.1 | Migration: enable `btree_gist` + the exclusion constraint; model spec hits it directly (overlap refused, back-to-back allowed, other statuses ignored) | `backend/db/migrate/*`, `backend/db/structure.sql`, `backend/spec/models/appointment_request_spec.rb` |
| 4.2 | Service specs first (accept; overlapping pending → rejected with `answered_at`; back-to-back untouched; other nutritionists untouched; cancelled untouched; returns `auto_rejected_ids`; 404/409/422), then `AppointmentRequests::Accept` | `backend/app/services/appointment_requests/accept.rb`, `backend/spec/services/appointment_requests/accept_spec.rb` |
| 4.3 | Concurrency specs first (two overlapping accepts → one wins; Accept vs Create → no new pending next to the accepted one; Accept vs Reject on the same request → one wins), then fix whatever fails | `backend/spec/services/appointment_requests/accept_concurrency_spec.rb` |
| 4.4 | rswag spec first, then `PATCH …/:id/accept` → 200 (+ `auto_rejected_ids`) / 404 / 409 (incl. exclusion violation) / 422; swaggerize | `backend/spec/requests/**`, `backend/app/controllers/api/v1/nutritionists/appointment_requests_controller.rb`, `backend/config/routes.rb`, `backend/swagger/v1/swagger.yaml` |
| 4.5 | `overlapping_pending_count` in the list API (one grouped query per page); rswag spec | `backend/app/controllers/…`, `backend/app/serializers/*`, `backend/spec/requests/**`, `backend/swagger/v1/swagger.yaml` |
| 4.6 | Tests first, then **Accept** in the modal: the overlap warning, toast "Request accepted · N overlapping requests rejected", refetch | `frontend/src/api/client.js`, `frontend/src/components/AnswerRequestModal.jsx`, `frontend/src/test/**`, `…/__tests__/*` |

**Check it yourself:** 1847N → open one of the overlapping group → the
warning says 2 → **Accept** → those 3 cards leave, the back-to-back one
stays; as a patient, request that accepted slot → "This time is no longer
available."

## F3.5 — Email the patient · [#32](https://github.com/09barbaras/nutri-challenge/pull/32)

| # | Task | Files |
| --- | --- | --- |
| 5.1 | Redis + Sidekiq: gems, `config/sidekiq.yml` (deleted in F4.2), Active Job adapter (`:test` in specs), `redis` and `sidekiq` compose services. *No Redis in CI: specs use the `:test` adapter and `:null_store`; add it only when a spec needs it* | `backend/Gemfile`, `backend/config/**`, `docker-compose.yml` |
| 5.2 | Mailer specs first, then `AppointmentRequestMailer#accepted/#rejected` (HTML + text, branded layout, `MAILER_FROM`, `FRONTEND_ORIGIN` link) | `backend/app/mailers/*`, `backend/app/views/appointment_request_mailer/*`, `backend/app/views/layouts/mailer.*`, `backend/spec/mailers/*` |
| 5.3 | Job specs first (sends once; skips when `notified_at` is set; a failed send leaves `notified_at` nil and raises for a retry), then `NotifyPatientJob` with 5 retries | `backend/app/jobs/appointment_requests/notify_patient_job.rb`, `backend/spec/jobs/**` |
| 5.4 | Service specs first (Reject enqueues 1 job; Accept enqueues 1 + one per auto-rejected; a rollback or error enqueues none; cancelled never), then enqueue after commit in both services | `backend/app/services/appointment_requests/{accept,reject}.rb`, `backend/spec/services/**` |
| 5.5 | Dev tools: `letter_opener_web` at `/letter_opener`, Sidekiq Web at `/sidekiq` (development only) | `backend/Gemfile`, `backend/config/routes.rb`, `backend/config/environments/development.rb` |
| 5.6 | README: Redis/Sidekiq, how to see emails and jobs | `README.md` |

**Check it yourself:** accept a request of the overlapping group →
`http://localhost:3000/letter_opener` shows 1 "confirmed" + 2
"declined"; `/sidekiq` shows the jobs done; retrying a done job sends
nothing new.

## F3.6 — E2E (moved to F4)

Built as F4.8 (see `docs/features/F4-polish.md`); kept here as it was planned.

| # | Task | Files |
| --- | --- | --- |
| 6.1 | Playwright in `frontend/e2e/` + config pointing at the compose stack | `frontend/package.json`, `frontend/playwright.config.js`, `frontend/e2e/*` |
| 6.2 | Flow 1: search → Schedule appointment → success screen | `frontend/e2e/schedule.spec.js` |
| 6.3 | Flow 2: picker → 1847N → accept one of the overlapping group → the overlapping cards vanish → the emails appear in `letter_opener` | `frontend/e2e/answer.spec.js` |
| 6.4 | CI job: `docker compose up`, seed, run Playwright | `.github/workflows/e2e.yml` |
| 6.5 | README + PLAN §5: E2E with Playwright (Capybara dropped) | `README.md`, `docs/PLAN.md` |

**Check it yourself:** `docker compose up` → `npx playwright test` in
`frontend/` → 2 passed.

## F3.7 — History (moved to Next steps)

Not planned: see `docs/PLAN.md` §4 Next steps. The history icon would
switch the panel to the nutritionist's answered requests (accepted +
rejected).

---

## Done when

- [x] Every F3.x check above passes and is shown with its output
- [x] Backend and frontend workflows green on every sub-step PR
- [x] F3.1–F3.5 PRs merged to `main` with your approval (F3.6 moved to F4)
- [x] PLAN.md updated (Q4, Q-C, Q-E, Q-H settled; new F3 split; Redis
      cache line; E2E with Playwright) in the F3 docs PR
