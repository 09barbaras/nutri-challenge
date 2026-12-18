# Nutritionist Appointments — working agreement

`docs/PLAN.md` is the source of truth for scope, decisions and open questions.
The challenge brief and mockups are in `docs/eng-full-stack-web-challenge-appointment-requests-.pdf` (local only, git-ignored).

## How we work

- **Super small steps.** One step = one reviewable change (e.g. "add rack-cors and allow the frontend origin"), never "set up the backend".
- **Propose before coding.** For each step, say what changes, which files, and how to test it. Wait for a yes.
- **Don't assume.** Anything marked open in `docs/PLAN.md` (§2a, §2b) stays open until the user decides it. Ask instead of picking defaults.
- **Grill each feature first.** Before building a feature (F0, F1…), settle its open questions with the user, then write its task list to `docs/features/<id>-<name>.md` for approval.
- **Show evidence.** After a change, run the relevant tests/checks and show the output, then give the user the exact command or page to verify it themselves.
- **Tests first for domain rules** (F2 request appointment, F3 answer request).

### Per-task flow

Once a feature's task list is approved, each task goes:

1. State the change in a few lines.
2. User approves.
3. Make it and give the verify command or page.
4. User approves the commit.
5. Before opening a sub-step's PR, run `/mattpocock-skills:code-review main`
   and show the findings.

No repetition or long explanations unless the user asks.

## Code conventions

- Backend classes and modules stay at most 100 lines of code (RuboCop
  `Metrics/ClassLength` / `ModuleLength`, comments and blank lines not
  counted). Specs mirror `app/` under `spec/`.
- Frontend layout: one component per file. Each page has a folder
  (`pages/Search/`, `pages/NutritionistRequests/`…) holding the
  components only it uses; components shared by pages go in
  `components/ui/` or `components/layout/`. API calls live in
  `api/<resource>.js` (`client.js` has the request helpers). Class
  strings shared inside a folder go in its `styles.js`. No `index.js`
  or other re-exports. Imports: packages, then `../`, then `./`.
- Frontend tests sit next to the file they test (`SearchBar.test.jsx` beside
  `SearchBar.jsx`); no `__tests__/` folders. Playwright specs stay in
  `frontend/e2e/`.
- Frontend files stay small: at most 150 lines for source and 250 for tests
  (blank lines and comments don't count), enforced by oxlint
  `max-lines`. Split by behaviour instead of raising the cap
  (`SearchPage.pagination.test.jsx`); helpers shared by split test
  files go in `src/test/`. No file is exempt.

## Git

- Never commit or push without the user's approval.
- One branch and one PR per sub-step (F0.1, F0.2…), named `<sub-step-id>-<short-name>` (e.g. `f0.1-rails-api`). Branch from `main` only after the previous sub-step's PR is merged (no stacked PRs). Merge to `main` once that sub-step's checks pass.
- A feature's task-list doc (`docs/features/…`) goes in its own small docs PR before the first sub-step.
- Commit messages use Conventional Commits with a scope:

  ```
  <type>(<scope>): <imperative summary, lower case, no period>

  <body: why the change was made, wrapped at 72 chars>
  ```

  - Types: `feat`, `fix`, `test`, `refactor`, `chore`, `docs`, `ci`, `style`, `perf`.
  - Scopes: `backend`, `frontend`, `infra` (docker, CI), `docs`, `repo` (root-level files).
  - No `Co-Authored-By` trailer.

## Environment

- Ruby: 3.4.13 via rbenv (pinned in `backend/.ruby-version`). The system Ruby (2.6) is too old; never use it.
- Postgres and Redis run in Docker; nothing is installed locally for them.
