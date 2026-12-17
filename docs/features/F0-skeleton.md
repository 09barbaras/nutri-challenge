# F0 — Project skeleton

Status: **done** · One branch and PR per sub-step:
`f0.1-rails-api`, `f0.2-react-app`, `f0.3-connect`, `f0.4-tailwind`,
`f0.5-docker`, each branched from `main` after the previous one is merged.
CI arrives with the app it checks, so every PR is checked from the first.

## Goal

A Rails API and a React app that run on their own and talk to each other,
plus the tooling to keep them healthy (linters, tests, Docker, CI).
Nothing that only a later feature needs.

**Acceptance criterion:** `docker compose up` shows the hello page with
"API: ok", and both CI workflows are green.

## Decisions (from the F0 grilling)

| # | Decision |
| --- | --- |
| Q-A | JavaScript (JSX), no TypeScript |
| Q-F | Hybrid: develop locally (Postgres in Docker); compose also runs `api` and `frontend` so reviewers only need `docker compose up` |
| Rails | Latest Rails 8.x, `--api -d postgresql --skip-solid --skip-kamal --skip-thruster --skip-test --skip-docker --skip-ci --skip-active-storage --skip-action-cable --skip-action-mailbox --skip-action-text` (our own Dockerfile in F0.5, our own CI at the repo root; no frameworks the API doesn't use) |
| Postgres | `postgres:17-alpine` |
| Tailwind | v4 via `@tailwindcss/vite`, tokens in an `@theme` block (no `tailwind.config.js`) |
| Hello page | Ends up showing "API: ok" from `GET /api/v1/health`, which checks the database only |
| API docs | rswag from F0.3: API request specs are written in rswag's format, generate `swagger/v1/swagger.yaml`, and Swagger UI serves it at `/api-docs` |
| Node | 24 LTS in `.nvmrc`, Docker and CI; `engines: ">=24"` |
| CI | One workflow per app, added with that app: backend (RuboCop, Brakeman, RSpec) in F0.1, frontend (Oxlint, Prettier check, Vitest, build) in F0.2; each runs only when its folder changes; no compose job |
| Scope rule | F0 only adds what the two apps need to talk. Everything else arrives with the feature that first needs it |

**Moved out of F0** (added by the first feature that needs them): Sidekiq,
letter_opener_web, Redis, `Rails.cache` → Redis, FactoryBot,
shoulda-matchers, SimpleCov, MSW.

## Still open

Nothing: the container questions were settled at F0.5 (see below).

---

## F0.1 — Rails API runs on its own · [#2](https://github.com/09barbaras/nutri-challenge/pull/2)

| # | Task | Files |
| --- | --- | --- |
| 1.1 | Install the Rails gem for Ruby 3.4.1 (rbenv) | — (local machine) |
| 1.2 | `rails new backend` with the agreed flags; remove any nested `backend/.git` it creates | `backend/**` |
| 1.3 | Root `docker-compose.yml` with a `db` service (Postgres, named volume, healthcheck); `.env.example` with the DB settings; `config/database.yml` reads them from the environment | `docker-compose.yml`, `.env.example`, `backend/config/database.yml` |
| 1.4 | `bin/rails db:prepare` against the Docker Postgres | — |
| 1.5 | Add `rspec-rails`, run `rails g rspec:install`, add one request spec for `GET /up` | `backend/Gemfile`, `backend/spec/**` |
| 1.6 | Make sure RuboCop (rails-omakase) and Brakeman pass on the generated app | `backend/.rubocop.yml` if needed |
| 1.7 | Backend CI workflow: Ruby from `backend/.ruby-version`, `postgres:17-alpine` service container, `rubocop`, `brakeman`, `rspec`; runs on pushes/PRs that touch `backend/**` or the workflow file | `.github/workflows/backend.yml` |

**Check it yourself**

```bash
docker compose up -d db
```

```bash
cd backend && bin/rails s
```

Open `http://localhost:3000/up` → green page. Then:

```bash
cd backend && bundle exec rspec && bin/rubocop && bin/brakeman
```

Then push the branch and open the PR → the **backend** workflow is green.
(`gh` isn't installed locally; open the PR from the GitHub page, or
install `gh` first.)

## F0.2 — React app runs on its own · [#3](https://github.com/09barbaras/nutri-challenge/pull/3)

| # | Task | Files |
| --- | --- | --- |
| 2.1 | `.nvmrc` with `24` at the repo root | `.nvmrc` |
| 2.2 | `npm create vite@latest frontend -- --template react` (JavaScript); `engines: { node: ">=24" }` | `frontend/**` |
| 2.3 | Static "Hello" page in `App.jsx` (no styling) | `frontend/src/App.jsx` |
| 2.4 | Oxlint (the template's linter; `react`, `jsx-a11y`, `oxc` plugins; `lint` fails on warnings) and Prettier (`semi: false`, `singleQuote: true`), with `lint`, `format`, `format:check` scripts | `frontend/.oxlintrc.json`, `frontend/.prettierrc`, `frontend/package.json` |
| 2.5 | Vitest + React Testing Library (jsdom), one test: "renders Hello" | `frontend/vite.config.js`, `frontend/src/App.test.jsx` |
| 2.6 | Frontend CI workflow: Node from `.nvmrc`, `npm ci`, `lint`, `format:check`, `test`, `build`; runs on pushes/PRs that touch `frontend/**`, `.nvmrc` or the workflow file | `.github/workflows/frontend.yml` |

**Check it yourself**

```bash
cd frontend && npm run dev
```

Open `http://localhost:5173` → "Hello". Then:

```bash
cd frontend && npm test && npm run lint && npm run format:check && npm run build
```

Then push and open the PR → the **frontend** workflow is green.

## F0.3 — Connect the two · [#4](https://github.com/09barbaras/nutri-challenge/pull/4)

| # | Task | Files |
| --- | --- | --- |
| 3.0 | Add rswag (`rswag-specs` in dev/test, `rswag-api` + `rswag-ui`), run its installer; Swagger UI at `/api-docs` | `backend/Gemfile`, `backend/config/initializers/rswag_*.rb`, `backend/config/routes.rb`, `backend/spec/swagger_helper.rb` |
| 3.1 | Request spec first, in rswag format: `GET /api/v1/health` → 200 `{ "status": "ok" }`; 503 `{ "status": "error" }` when the DB is unreachable | `backend/spec/requests/api/v1/health_spec.rb` |
| 3.1b | Generate the OpenAPI file (`bin/rails rswag:specs:swaggerize`) and commit it | `backend/swagger/v1/swagger.yaml` |
| 3.2 | `Api::V1::HealthController#show` (runs `SELECT 1`) and the `/api/v1` route namespace | `backend/app/controllers/api/v1/health_controller.rb`, `backend/config/routes.rb` |
| 3.3 | `rack-cors`: allow the frontend origin from `FRONTEND_ORIGIN` (default `http://localhost:5173`); spec for the CORS header | `backend/Gemfile`, `backend/config/initializers/cors.rb` |
| 3.4 | `frontend/.env.example` with `VITE_API_URL=http://localhost:3000`; `src/api/client.js` (plain `fetch`, base URL from `import.meta.env.VITE_API_URL`) | `frontend/.env.example`, `frontend/src/api/client.js` |
| 3.5 | Test first, then the page shows "API: ok", "API: unreachable" or "Checking API…" (the fetch is stubbed in the test) | `frontend/src/App.jsx`, `frontend/src/App.test.jsx` |

**Check it yourself:** with `db`, Rails and Vite all running, open
`http://localhost:5173` → "API: ok". Stop Rails and reload →
"API: unreachable". Open `http://localhost:3000/api-docs` → Swagger UI
lists `GET /api/v1/health`, and "Try it out" returns `{ "status": "ok" }`.

## F0.4 — Tailwind · [#5](https://github.com/09barbaras/nutri-challenge/pull/5)

| # | Task | Files |
| --- | --- | --- |
| 4.1 | Install `tailwindcss` + `@tailwindcss/vite`, add the plugin | `frontend/package.json`, `frontend/vite.config.js` |
| 4.2 | `src/styles/theme.css` with `@import "tailwindcss";` and an empty `@theme {}` (tokens are filled in with the first real screen) | `frontend/src/styles/theme.css`, `frontend/src/main.jsx` |
| 4.3 | Remove the Vite template's CSS; use one Tailwind class on the hello page to prove the pipeline | `frontend/src/App.jsx`, `frontend/src/*.css` |

**Check it yourself:** `npm run dev` → the hello text shows the Tailwind
class (e.g. bold), and `npm run build` succeeds.

## F0.5 — Docker for reviewers · [#6](https://github.com/09barbaras/nutri-challenge/pull/6)

Decided:

- **api runs in development mode** (`RAILS_ENV=development`). Swagger UI
  at `/api-docs` only exists there, no secrets are needed, and production
  mode would force HTTPS on localhost.
- **frontend runs the Vite dev server** (`--host 0.0.0.0`), matching the
  api. `VITE_API_URL` stays `http://localhost:3000`, because the browser
  runs on the host.
- **The code is copied into the images**, not mounted: reviewers get
  exactly what was committed, with no macOS/Linux `node_modules` clashes.
  After a code change, `docker compose up --build`. Local development is
  unchanged (`docker compose up -d db`, Rails and Vite on the host).

| # | Task | Files |
| --- | --- | --- |
| 5.1 | `backend/Dockerfile` + `.dockerignore`; the entrypoint runs `db:prepare` | `backend/Dockerfile`, `backend/.dockerignore`, `backend/bin/docker-entrypoint` |
| 5.2 | `frontend/Dockerfile` + `.dockerignore` (Node 24) | `frontend/Dockerfile`, `frontend/.dockerignore` |
| 5.3 | Add `api` (port 3000, waits for a healthy `db`) and `frontend` (port 5173) to compose | `docker-compose.yml` |

**Check it yourself:** stop the local Rails and Vite servers, then

```bash
docker compose up --build
```

Open `http://localhost:5173` → "API: ok".

---

## Done when

- [x] Every F0.x check above passes and is shown with its output
- [x] `docker compose up` on a clean checkout → "API: ok" at `localhost:5173`
  (local-only files are kept out of the images by `.dockerignore`)
- [x] Backend and frontend workflows green on every sub-step PR
- [x] All five sub-step PRs merged to `main` with your approval
