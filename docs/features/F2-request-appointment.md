# F2 — Request appointment

Status: **done** · One branch and PR per sub-step:
`f2.1-create-api`, `f2.2-modal`, `f2.3-day-picker`,
`f2.4-replace-pending`, `f2.5-race-protection`, `f2.6-slot-taken`,
each branched from `main` after the previous one is merged. The README
is updated in every sub-step that changes setup, running or behaviour.
**Tests first** for the domain rules.

## Goal

A patient asks for an appointment from a nutritionist's card: name,
email, a weekday and a 30-minute slot. A new request replaces the
patient's earlier pending one.

**Acceptance criteria**

- **Schedule appointment** on a card opens the modal with that card's
  selected service.
- A valid request → 201, a `pending` request, and the success screen.
- Only one pending request per email afterwards; the success screen
  says which one it replaced.
- Invalid input → 422, errors shown inline, values kept.
- A time overlapping an accepted request → 422 "no longer available".
- Two submits at once for the same email leave exactly one pending
  request.

## Decisions (from the F2 grilling)

| # | Decision |
| --- | --- |
| Q3 Date/time | A date plus a fixed **30-minute time list** (a dropdown, chosen over a button grid in F2.3). **Weekdays only**, first slot **09:00**, the appointment must **end by 19:00** (so a 60-min service's last slot is 18:00), **today to 6 months ahead**, past slots hidden. No availability calendar: taken slots are caught at submit (Q-G). Same rules checked in the UI and the API, in `Europe/Lisbon` |
| Date picker | **`@daypicker/react`** (DayPicker v10; `react-day-picker` is its legacy name), an inline calendar styled with Tailwind: weekends and out-of-range days greyed out and not clickable. The native date input can't block weekends |
| Patient data | A **`patients` table** (`name`, `email` unique). Each request finds or creates the patient by email and **updates the name to the newest one typed**. Ready for patient login later: with login, the controller passes `current_patient` and nothing else changes |
| Q-B Email | Plain string + `normalizes :email` (strip + downcase): stored as `ana@x.com`. Unique index on `email`. No `citext` |
| Q1 One pending | Required by the brief. The patient's earlier pending request(s) become **`cancelled`**, with **no email**. The 201 returns `replaced: {nutritionist_name, starts_at}` (or `null`) |
| Success copy | "**Request sent to Dr. Ana Silva**" · service · date and time · "We'll email you at ana@x.com when it's answered." Plus, only when something was replaced: "This replaces your pending request with Dr. Rui Costa (Tue, 15 Dec at 09:00)." Same nutritionist: "This replaces your previous pending request (…)." No warning before submit (would leak whether an email has requests) |
| Q-G Slot taken | 422 "This time is no longer available. Please pick another." when the range **overlaps an accepted request** of that nutritionist (half-open `[)`, so back-to-back is fine). Overlap with other patients' **pending** requests is allowed: the nutritionist chooses in F3. **Race with Accept:** `Create` locks the nutritionist row `FOR SHARE` before the overlap check (patients don't block each other; F3.4's `FOR UPDATE` waits for them, and they wait for it), so a new pending request can't slip in next to a just-accepted one. The nutritionist is locked **before** the old pending request is cancelled, to avoid a deadlock with `Accept` |
| Q-D Race | One transaction: **`pg_advisory_xact_lock(hashtext(email))`** on the normalised email → find or create the patient → cancel pending → overlap check → insert. The lock is released at commit or rollback, so a failed insert leaves no patient behind. Only the same email's submits wait; other patients run in parallel. (`create_or_find_by!` was dropped: the model's uniqueness validation raises before it can fall back.) The partial unique index stays as a safety net → **409** |
| Modal | Header: nutritionist, service, price, location (service **fixed**: change it on the card). Name, email, inline calendar, time dropdown (enabled once a date is picked). **All fields required.** The button is disabled while sending. Success replaces the form, with **Close** |
| Modal element | Native `<dialog>` + `showModal()`, styled with Tailwind (`backdrop:` for the overlay). No library: the browser handles Escape, focus and the inert page; a backdrop click closes it too. Tests polyfill `showModal`/`close` (jsdom lacks them) |
| Status | **Postgres enum** `appointment_request_status` with all 4 values (`pending accepted rejected cancelled`) from F2.1 |
| Columns now | `answered_at` and `notified_at` arrive in F2.1 (used in F3). **No `locale`**: emails are English, like the app, until F6 (i18n) |
| Split | API first (F2.1), then the modal (F2.2) and the picker (F2.3); the rest are vertical |

**Data model**

```
patients             id, name, email, timestamps
                     UNIQUE email (stored normalised)

appointment_requests id, patient_id FK, nutritionist_id FK, service_id FK,
                     starts_at:timestamptz, ends_at:timestamptz,
                     status appointment_request_status NOT NULL default 'pending',
                     answered_at, notified_at, timestamps
                     CHECK ends_at > starts_at
                     UNIQUE INDEX (patient_id) WHERE status = 'pending'   ← F2.4
                     idx: (nutritionist_id, status, starts_at)
```

`nutritionist_id` is denormalised (F3 queries and the overlap rule use
it); a validation keeps it equal to `service.nutritionist_id`.
`ends_at` = `starts_at` + the service's duration, set by the server.

**Validations:** name required (≤ 100 characters); email required and
valid; the service exists; `starts_at` on the grid (weekday, on a
`:00`/`:30` mark, from 09:00, ends by 19:00, in the future, ≤ 6 months
ahead).

**Edge cases:** double submit; the same patient with the same or another
nutritionist; earlier accepted requests don't block a new one; email
casing and spaces; a returning patient with a new name; today with no
slots left; a service whose duration doesn't fit any slot; the modal's
Escape, overlay click and focus; values kept after a 422.

## Still open

Nothing.

---

## F2.1 — Create API · [#21](https://github.com/09barbaras/nutri-challenge/pull/21)

| # | Task | Files |
| --- | --- | --- |
| 1.1 | Model spec first, then migration + `Patient` (`name`, `email` NOT NULL unique, `normalizes :email`, format validation, name ≤ 100) | `backend/db/migrate/*`, `backend/app/models/patient.rb`, `backend/spec/models/patient_spec.rb`, `backend/spec/factories/patients.rb` |
| 1.2 | Model spec first, then migration + `AppointmentRequest`: Postgres enum (4 values), FKs, `starts_at`/`ends_at`, `answered_at`, `notified_at`, CHECK `ends_at > starts_at`, index `(nutritionist_id, status, starts_at)`; validation that `nutritionist_id` matches the service | `backend/db/migrate/*`, `backend/app/models/appointment_request.rb`, `backend/spec/models/appointment_request_spec.rb`, `backend/spec/factories/appointment_requests.rb` |
| 1.3 | Specs first, then the grid rules as one object (`AppointmentRequests::Slot`?): weekday, `:00`/`:30`, from 09:00, ends by 19:00, future, ≤ 6 months, in `Europe/Lisbon` | `backend/app/services/appointment_requests/*`, `backend/spec/services/appointment_requests/*` |
| 1.4 | Service specs first, then `AppointmentRequests::Create`: find or create the patient by email, update the name, set `ends_at`, insert `pending`; returns a result | `backend/app/services/appointment_requests/create.rb`, `backend/spec/services/appointment_requests/create_spec.rb` |
| 1.5 | rswag spec first, then `POST /api/v1/appointment_requests` `{service_id, starts_at, patient: {name, email}}` → 201 / 422 `{errors: {field: [message]}}` (patient fields as `patient.name`, `patient.email`); swaggerize | `backend/spec/requests/api/v1/appointment_requests_spec.rb`, `backend/app/controllers/api/v1/appointment_requests_controller.rb`, `backend/app/serializers/*`, `backend/config/routes.rb`, `backend/swagger/v1/swagger.yaml` |

**Check it yourself:** `/api-docs` → `POST /api/v1/appointment_requests`
with a valid weekday slot → 201; a Saturday, 08:30, or 18:30 for a
60-min service → 422 with the field error.

## F2.2 — Modal · [#22](https://github.com/09barbaras/nutri-challenge/pull/22)

| # | Task | Files |
| --- | --- | --- |
| 2.1 | `createAppointmentRequest()` in the client; MSW handlers | `frontend/src/api/client.js`, `frontend/src/test/**` |
| 2.2 | Tests first, then `AppointmentModal`: header (nutritionist, service, price, location), name, email, free date and time inputs (replaced in F2.3), all required; button disabled while sending; 422 errors inline, values kept; success screen with **Close**; Escape, overlay click, focus | `frontend/src/components/AppointmentModal.jsx`, `…/__tests__/AppointmentModal.test.jsx` |
| 2.3 | Tests first, then **Schedule appointment** on the card is enabled and opens the modal with the selected service | `frontend/src/components/NutritionistCard.jsx`, `…/__tests__/NutritionistCard.test.jsx` |
| 2.4 | README: how to request an appointment | `README.md` |

**Check it yourself:** `http://localhost:5173` → pick a service on a card
→ **Schedule appointment** → the modal shows that service; submit empty
→ inline errors; submit valid → "Request sent to …".

## F2.3 — Day picker + time rules · [#23](https://github.com/09barbaras/nutri-challenge/pull/23)

| # | Task | Files |
| --- | --- | --- |
| 3.1 | Add `@daypicker/react`; style it with the §6 tokens through `classNames` | `frontend/package.json`, `frontend/src/components/DateCalendar.jsx` |
| 3.2 | Tests first, then the slot rules in the frontend (same as 1.3): weekdays, today to 6 months (Lisbon), 30-min slots from 09:00 that end by 19:00, past slots hidden today | `frontend/src/utils/slots.js`, `…/__tests__/slots.test.js` |
| 3.3 | Tests first, then the calendar + time dropdown in the modal: weekends and out-of-range days disabled; the dropdown is enabled once a date is picked; "No times left today" when empty; a new day clears a time it doesn't offer; sent as `starts_at` with the Lisbon offset | `frontend/src/components/DateCalendar.jsx`, `frontend/src/components/AppointmentModal.jsx`, `…/__tests__/*` |

**Check it yourself:** open the modal → Saturdays can't be clicked; pick
a date → 09:00 … last slot that ends by 19:00; today → only future
slots; submit → 201.

## F2.4 — Replace pending · [#24](https://github.com/09barbaras/nutri-challenge/pull/24)

| # | Task | Files |
| --- | --- | --- |
| 4.1 | Migration: partial unique index `(patient_id) WHERE status = 'pending'`; model spec hits it directly | `backend/db/migrate/*`, `backend/spec/models/appointment_request_spec.rb` |
| 4.2 | Service specs first, then `Create` cancels the patient's pending request(s) in the same transaction (no email) and returns `replaced` | `backend/app/services/appointment_requests/create.rb`, `backend/spec/services/appointment_requests/create_spec.rb` |
| 4.3 | rswag spec: 201 includes `replaced: {nutritionist_name, starts_at}` or `null`; swaggerize | `backend/spec/requests/**`, `backend/app/serializers/*`, `backend/swagger/v1/swagger.yaml` |
| 4.4 | Tests first, then the success screen's "This replaces…" line (other vs same nutritionist) | `frontend/src/components/AppointmentModal.jsx`, `…/__tests__/AppointmentModal.test.jsx` |

**Check it yourself:** request twice as `test@example.com` → the second
success screen shows "This replaces…"; `bin/rails runner
'p AppointmentRequest.pending.count'` → one per patient.

## F2.5 — Race protection · [#25](https://github.com/09barbaras/nutri-challenge/pull/25)

| # | Task | Files |
| --- | --- | --- |
| 5.1 | Specs first (two threads, same email → one pending; different emails → both run), then an advisory lock on the email at the start of the transaction | `backend/app/services/appointment_requests/create.rb`, `backend/spec/services/appointment_requests/create_concurrency_spec.rb` |
| 5.2 | `ActiveRecord::RecordNotUnique` on the pending index → 409; rswag spec; the modal shows "Something went wrong. Please try again." | `backend/app/controllers/api/v1/appointment_requests_controller.rb`, `backend/spec/requests/**`, `backend/swagger/v1/swagger.yaml`, `frontend/src/components/AppointmentModal.jsx`, `…/__tests__/*` |

**Check it yourself:** `bundle exec rspec spec/services/appointment_requests`
→ the concurrency specs are green.

## F2.6 — Slot already accepted · [#26](https://github.com/09barbaras/nutri-challenge/pull/26)

| # | Task | Files |
| --- | --- | --- |
| 6.1 | Service and concurrency specs first, then `Create` locks the nutritionist `FOR SHARE` and returns 422 "This time is no longer available. Please pick another." when the range overlaps an accepted request of that nutritionist (`[)`; back-to-back allowed; pending overlap allowed) | `backend/app/services/appointment_requests/create.rb`, `backend/spec/services/appointment_requests/create_spec.rb`, `…/create_concurrency_spec.rb` |
| 6.2 | rswag spec for the 422; swaggerize | `backend/spec/requests/**`, `backend/swagger/v1/swagger.yaml` |
| 6.3 | Seeds: a few patients and accepted requests on upcoming weekdays (idempotent), so it can be tested before F3 exists | `backend/db/seeds.rb` |
| 6.4 | The modal shows the slot error under the time dropdown | `frontend/src/components/AppointmentModal.jsx`, `…/__tests__/*` |

**Check it yourself:** `bin/rails db:seed` → pick a seeded nutritionist
and the seeded accepted slot → "This time is no longer available."; the
slot right after it → 201.

---

## Done when

- [x] Every F2.x check above passes and is shown with its output
- [x] Backend and frontend workflows green on every sub-step PR
- [x] F2.1–F2.6 PRs merged to `main` with your approval
