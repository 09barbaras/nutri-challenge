# F8 — Review fixes

Status: **F8.1–F8.9 done; F8.10–F8.14 not done** (out of time before submitting; README Known limitations lists what they would fix) · One branch and PR per sub-step:
`f8.1-backend-logic`, `f8.2-backend-cleanups`, `f8.3-colocate-tests`,
`f8.4-searchbar-toast`, `f8.5-api-errors`, `f8.6-query-hooks`,
`f8.7-page-param`, `f8.8-split-large-files`, `f8.9-folder-structure`,
`f8.10-a11y-api-url`, `f8.11-query-state`, `f8.12-error-boundary`,
`f8.13-lisbon-time`, `f8.14-final-review`, each
branched from `main` after the previous one is merged. **Tests first**
for every behaviour change; refactors keep the existing tests green.

## Goal

Act on the backend and frontend reviews before submitting: fix the real
defects, remove the duplication they found, and give the frontend small
files, custom hooks and one error vocabulary. Every merge keeps the
challenge ready to submit: CI (backend, frontend, E2E) green,
`docker compose up --build` works, the README is current.

**Acceptance criteria**

- `2026-04-31T10:00` is rejected with a 422, not booked on 1 May.
- Two nutritionists tied on distance and name never repeat or vanish
  across search pages.
- A pending request whose time has passed is cancelled without a
  "replaces" message.
- Typing after the crosshair's *Current location* searches for what was
  typed; two "Request rejected" toasts in a row each stay 4 s.
- No frontend source file over 150 lines and no test file over 250
  (blank lines and comments not counted), enforced by `npm run lint`.
- Tests sit next to the file they test; no `__tests__/` folders.

## Decisions (from the review grilling)

| # | Decision |
| --- | --- |
| Scope | Bugs + a light refactor + the backend logic defects. Not the whole frontend refactor plan: MSW restructure, `useNativeDialog`, `CenteredPanel` and the `NutritionistCard` split are left out. Added after checking F8 against the brief's *code quality* criterion (clarity, modularity, reusability, maintainability, correctness): `QueryState` with shared loading strings, a global error boundary, shared Lisbon time helpers, and a final whole-repo review |
| Impossible dates | `Create` rejects `starts_at` unless `Date.valid_date?` holds for its year, month and day → 422 on `starts_at` (Rails' *is invalid*) |
| Search ties | `NutritionistSearch` sorts by `…, :name, :id` |
| Past pending | Still cancelled (the one-pending-per-patient index needs it), but `replaced` is only returned when its `starts_at` is in the future; otherwise `replaced: null` and the success screen shows no "replaces" line |
| Email as identity | **Unchanged.** The `replaced` details (nutritionist, date) stay, and a returning patient's name is still overwritten. README Known limitations says so, along with "the patient whose request is cancelled gets no email" |
| Email when Redis is down | **Unchanged code** (logged and skipped, as `answer.rb` explains). PLAN Q-E and README Known limitations say so |
| Backend cleanups | All five: one avatar-URL helper; one `ends_at` used by both `SlotRules` and `Create`; one ISO-8601 helper for the three serializers; `taken?` becomes an `AppointmentRequest` scope next to `overlapping_answerable`; tiny fixes (the wrong `reorder` comment, `backend/README.md` points to the root README). `nutritionist_id` stays in the `replaced` payload: the success screen uses it to pick the same-nutritionist copy (found in F8.2). Message chains and the seed re-run are left as they are |
| Test layout | **Colocated:** `SearchBar.test.jsx` next to `SearchBar.jsx`; the five `__tests__/` folders go. Backend `spec/` already mirrors `app/` (RSpec convention) and stays |
| File size | Oxlint `max-lines`: **150** for source, **250** for tests (`skipBlankLines`, `skipComments`). F8.3 turns it on with a temporary list of today's oversized files; each later PR removes its own entries, and F8.8 empties the list. Backend: RuboCop `Metrics/ClassLength` and `ModuleLength` turned back on at **100** code lines (omakase disables them; every class already fits) |
| New code | Hooks in `src/hooks/`, query keys and query hooks in `src/queries/` (frontend refactor plan G2), each with its test beside it |
| Errors | `ApiError` (`ValidationError` stays a subclass while migrating) + one `errorMessage(error, t, overrides)`; replaces `formErrors`' general message, `AnswerRequestModal.failureMessage` and the inline 401 check. An empty 204 body returns `null` |
| Query layer | `queryKeys` keeps today's key shapes (cache unchanged); hooks `useNutritionists`, `useNutritionistPicker`, `useAppointmentRequests` (with `refresh` and `isUnauthorized`), `useAnswerRequest`, `useCreateAppointmentRequest` |
| Pages | `usePageParam` → `{ page, hrefFor }` (no `?page=1`, keeps the filters); `?page=` accepts only `/^[1-9]\d*$/` |
| Small wins | Each *Answer request* button gets its own accessible name (`requests.answerFor`, EN + PT). `API_URL` falls back to `localhost:3000` only when `import.meta.env.DEV` (compose runs the dev server, so it still works); a production build without `VITE_API_URL` fails at startup with a clear message. `AppProviders` is left out; the error boundary is F8.12 |
| Tests | Add `@testing-library/user-event` and use it in new and changed tests only (the other `fireEvent` calls stay). Add the review's six missing tests, each in the sub-step that touches that code |
| Folders | Added after F8.8: pages grouped by page (`pages/Search/`, `pages/NutritionistPicker/`, `pages/NutritionistRequests/`, `pages/NotFound/`), **one component per file**. A component lives with the only page that uses it; shared ones go in `components/ui/` or `components/layout/`. API calls split by resource: `api/nutritionists.js`, `api/appointmentRequests.js`; `api/client.js` keeps the request helpers. Tests move with their file (not split further). No `index.js` re-exports. `hooks/`, `queries/`, `utils/`, `i18n/` unchanged |
| F7 | Elasticsearch: **not done.** PLAN and README say so |
| Docs | Done in this doc's own PR (F8.0): PLAN Q-E wording, F7 not done, "page out of range returns an empty list" gains "(the frontend then shows page 1)" to match F1, F8 added; README Known limitations gets the email-as-identity, cancel-email and Redis-down lines |
| Process | You approve this doc once. For each sub-step: change → checks → `/mattpocock-skills:code-review main` → one stop with the evidence for your commit + PR approval |

## Still open

Nothing.

---

## F8.1 — Backend logic

| # | Task | Files |
| --- | --- | --- |
| 1.1 | Specs first, then `Create` rejects a date that doesn't exist (`2026-04-31`, `2026-02-29`) with a 422 on `starts_at` | `backend/app/services/appointment_requests/create.rb`, `backend/spec/services/appointment_requests/create_spec.rb`, `backend/spec/requests/api/v1/appointment_requests_spec.rb` |
| 1.2 | Spec first (two nutritionists with the same name and distance, one per page), then `:id` as the last sort key | `backend/app/queries/nutritionist_search.rb`, `backend/spec/queries/nutritionist_search_spec.rb` |
| 1.3 | Specs first, then a past pending request is still cancelled but `replaced` is `null` | `backend/app/services/appointment_requests/create.rb`, `backend/spec/services/appointment_requests/create_spec.rb` |

**Check it yourself:** `docker compose up --build`, then
`curl -s -X POST localhost:3000/api/v1/appointment_requests -H 'Content-Type: application/json' -d '{"service_id":1,"starts_at":"2026-04-31T10:00:00+01:00","patient":{"name":"A","email":"a@x.com"}}' | jq`
→ 422 on `starts_at`.

## F8.2 — Backend cleanups

Behaviour unchanged.

| # | Task | Files |
| --- | --- | --- |
| 2.1 | One avatar-URL helper for both nutritionist serializers | `backend/app/serializers/nutritionist_serializer.rb`, `…/nutritionist_picker_serializer.rb` (+ the helper) |
| 2.2 | One `ends_at` (from `starts_at` + the service's duration) used by `SlotRules` and `Create` | `backend/app/services/appointment_requests/{slot_rules,create}.rb` |
| 2.3 | One ISO-8601 helper for the three request serializers | `backend/app/serializers/{appointment_request,nutritionist_request,replaced_request}_serializer.rb` |
| 2.4 | Spec first, then `taken?` becomes an `AppointmentRequest` scope | `backend/app/models/appointment_request.rb`, `backend/app/services/appointment_requests/create.rb`, `backend/spec/models/appointment_request_spec.rb` |
| 2.5 | Fix the `reorder` comment; `backend/README.md` links to the root README. `nutritionist_id` stays in `replaced` (the frontend uses it) | `backend/app/queries/nutritionist_search.rb`, `backend/README.md` |

**Check it yourself:** `cd backend && bundle exec rubocop && bundle exec brakeman -q && bundle exec rspec`.

## F8.3 — Colocate tests + file-size lint

A pure move plus a lint rule; no logic changes.

| # | Task | Files |
| --- | --- | --- |
| 3.1 | `git mv` every `src/**/__tests__/*` next to its source file; fix imports | `frontend/src/**` |
| 3.2 | Oxlint `max-lines` (150 source / 250 tests, blank lines and comments skipped) with an override list of today's oversized files | `frontend/.oxlintrc.json` |
| 3.3 | CLAUDE.md: tests colocated; the size caps. Backend: RuboCop class/module cap at 100 | `CLAUDE.md`, `backend/.rubocop.yml` |

**Check it yourself:** `cd frontend && npm test && npm run lint && npm run format:check`;
`find src -name __tests__` prints nothing.

## F8.4 — SearchBar and Toast

| # | Task | Files |
| --- | --- | --- |
| 4.1 | Add `@testing-library/user-event` | `frontend/package.json`, `frontend/package-lock.json` |
| 4.2 | Tests first (user-event), then editing *Current location*: typing keeps only the typed text, Backspace clears, select-all then type keeps the typed text | `frontend/src/components/SearchBar.{jsx,test.jsx}` |
| 4.3 | Missing tests: location error codes 2 and 3 show *unavailable*; the crosshair is disabled while locating; the message clears on the next search | `frontend/src/components/SearchBar.test.jsx` |
| 4.4 | Tests first, then `useToast` gives each toast a new id; `Toast` restarts its 4 s and replaces its message element when the id changes; page test: two rejects in a row | `frontend/src/hooks/useToast.{js,test.js}`, `frontend/src/components/Toast.{jsx,test.jsx}`, `frontend/src/pages/NutritionistRequestsPage.{jsx,test.jsx}` |

**Check it yourself:** `http://localhost:5173` → crosshair → type
"Porto" → the box shows "Porto"; Backspace clears it.
`/nutritionists` → pick one → reject two requests within 4 s → the
second toast stays its full 4 s.

## F8.5 — API errors

| # | Task | Files |
| --- | --- | --- |
| 5.1 | Tests first, then `ApiError` (`status`, `apiMessage`: the API's sentence or null), `ValidationError` as its subclass with the field `errors` (so no `isValidation`/`fieldErrors` getters), `hasStatus`; `apiRequest` returns `null` on 204 or an empty body | `frontend/src/api/{errors,client}.js` (+ tests) |
| 5.2 | Tests first, then `errorMessage(error, t, overrides)`; `formErrors` → `mapFormError` uses it for `general` and guards empty or non-string messages | `frontend/src/utils/{errorMessage,formErrors}.js` (+ tests) |
| 5.3 | Missing test: Reject fails, then Accept succeeds → the old error clears and `onAnswered` gets the accept message. Then `AnswerRequestModal` uses `errorMessage(error, t, { 404: 'answer.gone' })` | `frontend/src/components/AnswerRequestModal.{jsx,test.jsx}` |

**Check it yourself:** `cd frontend && npm test && npm run lint`; the
app behaves as before.

## F8.6 — Query hooks

| # | Task | Files |
| --- | --- | --- |
| 6.1 | `queryKeys` with today's shapes | `frontend/src/queries/keys.js` |
| 6.2 | `useAppointmentRequests` (scoped `placeholderData`, `refresh`, `isUnauthorized`) + `useAnswerRequest`; the requests page and answer modal use them | `frontend/src/queries/*`, `frontend/src/pages/NutritionistRequestsPage.jsx`, `frontend/src/components/AnswerRequestModal.jsx` |
| 6.3 | `useNutritionists`, `useNutritionistPicker`, `useCreateAppointmentRequest`; their pages and modal use them | `frontend/src/queries/*`, `frontend/src/pages/{SearchPage,NutritionistPickerPage}.jsx`, `frontend/src/components/AppointmentModal.jsx` |

**Check it yourself:** `cd frontend && npm test && npm run lint`; search,
book, accept and reject behave as before.

## F8.7 — Page param

| # | Task | Files |
| --- | --- | --- |
| 7.1 | Tests first (`2abc`, `1.5`, `0`, `-1`, empty → page 1), then strict `pageFrom` | `frontend/src/utils/pageParam.{js,test.js}` |
| 7.2 | Tests first, then `usePageParam` → `{ page, hrefFor }`; both paginated pages use it | `frontend/src/hooks/usePageParam.{js,test.jsx}`, `frontend/src/pages/{SearchPage,NutritionistRequestsPage}.jsx` |

**Check it yourself:** `http://localhost:5173/?page=2abc` → page 1;
`?page=2` → page 2 with the filters kept.

## F8.8 — Split the large files

Ends with the `max-lines` override list empty.

| # | Task | Files |
| --- | --- | --- |
| 8.1 | Missing tests first: no date sends `starts_at: null` and shows the date/time error; errored fields are `toBeInvalid()`; `fill()` moves to user-event | `frontend/src/components/AppointmentModal.test.jsx` |
| 8.2 | `useAppointmentRequestForm` + `RequestFormFields` + `RequestSent` out of `AppointmentModal` | `frontend/src/hooks/useAppointmentRequestForm.{js,test.js}`, `frontend/src/components/*` |
| 8.3 | `AppointmentRequestList` out of `NutritionistRequestsPage` | `frontend/src/components/AppointmentRequestList.jsx`, `frontend/src/pages/NutritionistRequestsPage.jsx` |
| 8.4 | Split the test files over 250 lines by behaviour (e.g. `SearchPage.pagination.test.jsx`); empty the override list | `frontend/src/**/*.test.*`, `frontend/.oxlintrc.json` |

**Check it yourself:** `cd frontend && npm test && npm run lint`; the
override list in `.oxlintrc.json` is gone.

## F8.9 — Folder structure

Behaviour unchanged; files move with `git mv` (tests with them) and
imports follow. Every component gets its own file, named after it.

```
src/
  api/          client.js (request helpers, API_URL), errors.js,
                nutritionists.js, appointmentRequests.js
  components/
    ui/         Avatar, Button, ComingSoonButton, Message, LoadError,
                Modal, PageArrow
    layout/     Header, Footer
  pages/
    Search/     SearchPage, SearchResults, SearchBar, OriginBanner,
                Pagination
      NutritionistCard/  NutritionistCard, NutritionistCardSkeleton,
                         CardDetail, LocationLines, ServiceDetails,
                         ServiceSelect
      AppointmentModal/  AppointmentModal, ServiceSummary, RequestForm,
                         RequestFormFields, RequestSent, Field,
                         FieldError, DateCalendar
    NutritionistPicker/  NutritionistPickerPage, PickerGrid,
                         NutritionistLink, PendingCount, PickerSkeletonCard,
                         styles.js (the grid and card classes they share)
    NutritionistRequests/  NutritionistRequestsPage,
                           AppointmentRequestList, RequestFiller,
                           RequestCard, RequestCardSkeleton, IconLine,
                           LogIn, Toast, styles.js (the card's box)
      AnswerRequestModal/  AnswerRequestModal, AnswerRequest
    NotFound/   NotFoundPage
```

| # | Task | Files |
| --- | --- | --- |
| 9.1 | `api/client.js` keeps `apiRequest`, `apiGet/Patch/Post`, `API_URL` and `asNutritionist`; the calls move to `api/nutritionists.js` and `api/appointmentRequests.js`, their tests with them | `frontend/src/api/*` and their callers |
| 9.2 | Shared components into `components/ui/` and `components/layout/`; `Message.jsx` and `Field.jsx` split into one file per component | `frontend/src/components/**` |
| 9.3 | Each page into its folder, with the components only it uses; inner components (`SkeletonCard`, `Filler`, `Detail`, `When`…) get their own files. The card's `Detail` becomes `CardDetail`; the answer modal's `Detail` and the request card's `When` were the same, so they become one `IconLine` | `frontend/src/pages/**`, `frontend/src/components/**`, `frontend/src/App.jsx` |
| 9.4 | `src/test/` helpers follow the new paths; CLAUDE.md describes the layout | `frontend/src/test/*`, `CLAUDE.md` |

**Check it yourself:** `cd frontend && npm test && npm run lint && npm run build`
(same test count as before); `find src/components -maxdepth 1 -name '*.jsx'`
prints nothing; the app behaves as before.

## F8.10 — Answer labels, API_URL

| # | Task | Files |
| --- | --- | --- |
| 10.1 | Test first, then each *Answer request* button is named for its patient (`requests.answerFor`, EN + PT) | `frontend/src/pages/NutritionistRequests/RequestCard.{jsx,test.jsx}`, `frontend/src/i18n/{en,pt}.json` |
| 10.2 | Test first, then `API_URL` falls back only in dev | `frontend/src/api/client.{js,test.js}` |
| 10.3 | Missing test: `ComingSoonButton` is described as *Coming soon* and clicking it does nothing | `frontend/src/components/ui/ComingSoonButton.test.jsx` |

**Check it yourself:** `/nutritionists` → a requests page → a screen
reader (or the accessibility tree) names each button *Answer request
from …*; `docker compose up --build` still works.

## F8.11 — QueryState

| # | Task | Files |
| --- | --- | --- |
| 11.1 | Tests first, then `QueryState`: pending → the page's skeleton, error → `LoadError` with *Try again*, empty → the page's empty state, else its children with the data | `frontend/src/components/ui/QueryState.{jsx,test.jsx}` |
| 11.2 | The three pages use it; their own skeletons and empty states stay | `frontend/src/pages/{Search/SearchPage,NutritionistPicker/NutritionistPickerPage,NutritionistRequests/NutritionistRequestsPage}.jsx` |
| 11.3 | The identical `search.loading`/`loadError` and `picker.loading`/`loadError` become one `nutritionists.*` pair (EN + PT); the key test still passes | `frontend/src/i18n/{en,pt}.json`, the two pages |

**Check it yourself:** stop the API (`docker compose stop api`) → each
page shows its error and *Try again*; start it → *Try again* loads.

## F8.12 — Error boundary

| # | Task | Files |
| --- | --- | --- |
| 12.1 | Tests first, then `AppErrorBoundary`: a render error shows a translated *Something went wrong* panel with a *Reload* button instead of a blank page; the error is logged | `frontend/src/components/layout/AppErrorBoundary.{jsx,test.jsx}`, `frontend/src/i18n/{en,pt}.json` |
| 12.2 | `main.jsx` wraps the app in it | `frontend/src/main.jsx` |

**Check it yourself:** `cd frontend && npm test`; the fallback is shown
in the component test (no page can be made to crash on purpose).

## F8.13 — Lisbon time helpers

Behaviour unchanged; the existing `slots` and `lisbonTime` tests are the
safety net.

| # | Task | Files |
| --- | --- | --- |
| 13.1 | Tests first, then one module with the time zone and its parts: `lisbonDateParts(instant)`, `lisbonDateString(instant)` | `frontend/src/utils/lisbon.{js,test.js}` |
| 13.2 | `slots.js` and `lisbonTime.js` use it instead of their own `'Europe/Lisbon'` formatters; a Lisbon instant and a plain calendar date stay separate | `frontend/src/utils/{slots,lisbonTime}.js` |

**Check it yourself:** `cd frontend && npm test`; booking still offers
the same times, including across the March and October clock changes.

## F8.14 — Final review

| # | Task | Files |
| --- | --- | --- |
| 14.1 | Review the whole repo (not a diff) against the brief's criteria, code quality first: clarity, modularity, reusability, maintainability, correctness; report findings ranked | — |
| 14.2 | Fix what you approve from it, small fixes only; anything bigger goes in README Known limitations | as found |
| 14.3 | PLAN and README mark F8 done | `README.md`, `docs/PLAN.md`, this doc |

**Check it yourself:** `docker compose up --build` from a fresh clone
works; CI green on `main`.

---

## Done when

- [x] Every F8.1–F8.9 check above passes and is shown with its output
- [x] Backend, frontend and E2E workflows green on every sub-step PR
- [x] F8.1–F8.9 PRs merged to `main` with your approval (#58–#68)
- [ ] F8.10–F8.14: not done
