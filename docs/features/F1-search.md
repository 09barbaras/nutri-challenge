# F1 — Search (match mockup 1)

Status: **done** (F1.1–F1.8). F1.9 and F1.10 moved to **F5**; their task lists below are superseded by [`F5-location.md`](F5-location.md) · One branch and PR per sub-step:
`f1.1-layout`, `f1.2-nutritionists-list`, `f1.3-postgis`,
`f1.4-services-locations`, `f1.5-service-dropdown`, `f1.6-name-service-filter`,
`f1.7-pagination`, `f1.8-braga-distance`, each branched from `main`
after the previous one is merged. The location input and crosshair
are now F5.1 and F5.2 (see `docs/PLAN.md` §4). The README is
updated in every sub-step that changes setup, running or behaviour.

## Goal

A patient finds nutritionists by name or service, nearest to Braga first,
on a page that matches mockup 1. Typing a location or using the
current one moved to F5 (F5.1, F5.2).

**Acceptance criteria**

- Side-by-side with the mockup at 1280px matches, apart from the agreed
  differences: own logo ("Nutri"), "Personal page" label, no "FOLLOW-UP"
  pill, no location input or crosshair until F5, no header link
  until F3.1.
- The URL round-trips the search (`?q=`, `?page=`).
- "follow" returns only nutritionists with a matching service, nearest
  to Braga first, each card showing its nearest matching service.
- `bin/rails db:seed` runs twice without duplicates.
- F5.1 adds: `?location=` round-trips; request specs use Geocoder's
  `:test` lookup (no network).

## Decisions (from the F1 grilling)

| # | Decision |
| --- | --- |
| Logo | lucide `heart` + "Nutri" wordmark, sized and placed like the mockup's (not the "nutrium" brand) |
| Font | `@fontsource/nunito-sans`, weights 300/400/600 only, bundled (no Google Fonts call) |
| Header link | "Are you a nutrition professional?…" is **left out** until the nutritionists page exists (F3.1) |
| Router | React Router arrives with the first sub-step that needs URL state (F1.6) |
| Search band | Each control arrives with its behaviour: name input + Search in F1.6, location input in F5.1, crosshair in F5.2. F1.1 ships the empty band at its final height |
| Q-I | **Alba** for JSON serialization |
| Avatars | Bundled SVG illustrations in `backend/public/avatars/`, `nutritionists.avatar_url` points at them; initials circle when null |
| Price | Formatted on the frontend with `Intl.NumberFormat` (EN: `€25.00`), API sends `price_cents` + `currency` |
| Matching | Substring match, ignoring case and accents (`unaccent` + `ILIKE`, `%`/`_` escaped, trigram GIN indexes). **No typo tolerance in Postgres**: that's F7's job (Elasticsearch) |
| Submit | Search runs on Enter or the Search button only (no live search) |
| Crosshair | Browser geolocation in its own sub-step (F5.2) |
| Geo cache | `Rails.cache` for the geocoding results (`:null_store` in tests); moving it to Redis is optional, with F5.1 (F3 decision) |
| Distance | **PostGIS** + `activerecord-postgis-adapter`; `locations.coords geography(Point, 4326) NOT NULL`, `ST_Distance`. **No GiST index**: the sort takes each nutritionist's nearest service (a per-nutritionist minimum), which can't use it; add one when a query can (nearest locations, `ST_DWithin` radius). Image `postgis/postgis:17-3.5-alpine` |
| PostGIS timing | Its own infra-only sub-step (F1.3), right before the first table that needs it |
| Location scope | Distance ordering is core (the brief's search page: "ordered by distance", Braga by default), so F1.8 sorts from **Braga** with no input. The location input (geocoding, banner, distance line) and the crosshair are extra mile: F1.9 and F1.10, now **F5.1 and F5.2** |
| Card service order | Found **only through a service name** → the matching services first, then the rest, each nearest first: the card opens on the service the patient searched for, not on a nearer non-matching one. **Name matched** (even if a service matched too) or no term → all services nearest first. The card already preselects the first service |
| Name match wins | When the term matches the nutritionist's name, their distance is to their nearest service of all, even if a service also matched. Only a nutritionist found through a service name alone is measured to that matching service |
| Distance on card | Muted line under the location ("2.3 km away", `850 m` under 1 km), **only when the user's location was found** |
| Origin banner | **Only when the location was not found**: "We couldn't find "xyz". Showing results near Braga." Blank or found → no banner |
| Responsive | Desktop per mockup plus a simple mobile stack below `md`, built into each component |
| Personal page | Labelled "Personal page" (brief), `aria-disabled`, title "Coming soon" |
| Schedule appointment | Shown from F1.2 as `aria-disabled` "Coming soon"; F2.1 wires it |
| Natural keys | `nutritionists.license_number` NOT NULL unique; `locations` unique `(address, city)`; `services` unique `(nutritionist_id, name)`. Seeds use `find_or_initialize_by` on them |
| Pagination | Pagy, 5 per page, series with 7 slots (gaps only above 7 pages). `< 1 >` shown even with one page. Prev/next always shown and working; disabled at the ends. A new search resets to page 1. No matches → no links. `?page=` past the end → page 1. Changing page scrolls to the top |
| Pagination API | `meta: {page, pages, count, series}`; the serializer maps Pagy's series to `[1, 2, {current: 3}, 4, "gap", 12]` |
| States | Loading: 3 skeleton cards (old results stay, dimmed, during a new search). Empty: "No nutritionists found" (+ "Try another name or service." when there's a term). Error: "Something went wrong loading nutritionists." + **Try again** |
| Not found | A catch-all route renders "Page not found" + "Back to search" (F1.6) |
| Nominatim | User-Agent `nutri-challenge/1.0 (+<repo URL>)`, overridable with `NOMINATIM_USER_AGENT`; `countrycodes: pt`; results cached 30 days |
| No services | A nutritionist with no services is found by name and sorted last (PLAN rule, unchanged) |

**Search rules** (PLAN §4): the term matches the nutritionist's name
**or** any service name. A nutritionist's distance is the minimum over
all their services' locations; when they were found only through a
service name, the minimum over the matching services' locations. Order: distance, then name. Blank location →
origin Braga (fixed coordinates, no API call), same for not found or a
Nominatim error/timeout; never a 500.

## Still open

Nothing.

---

## F1.1 — Layout & theme · [#10](https://github.com/09barbaras/nutri-challenge/pull/10)

| # | Task | Files |
| --- | --- | --- |
| 1.1 | Eyedropper the PDF mockups; fill the §6 tokens into `@theme` (colours, `font-sans`, radius, card shadow) | `frontend/src/styles/theme.css` |
| 1.2 | Add `@fontsource/nunito-sans` (300/400/600) and `lucide-react` | `frontend/package.json`, `frontend/src/main.jsx` |
| 1.3 | Test first, then `Header`: heart + "Nutri" wordmark on `brand-500`, empty search band on `brand-600` at its final height | `frontend/src/components/Header.jsx`, `…/__tests__/Header.test.jsx` |
| 1.4 | App shell: `page-bg` background, centred content column like the mockup; drop the "Hello / API: ok" page (the health check stays in the API) | `frontend/src/App.jsx`, `frontend/src/App.test.jsx` |
| 1.5 | README: the hello page is gone (health check still at `/api/v1/health`) | `README.md` |

**Check it yourself:** `cd frontend && npm run dev` → header and green band
match the mockup's top at 1280px; at 375px nothing overflows.

## F1.2 — Nutritionists list · [#12](https://github.com/09barbaras/nutri-challenge/pull/12)

| # | Task | Files |
| --- | --- | --- |
| 2.1 | Add FactoryBot and shoulda-matchers (first model) | `backend/Gemfile`, `backend/spec/support/**` |
| 2.2 | Model spec first, then migration + model `Nutritionist` (`name`, `title`, `license_number` NOT NULL unique, `avatar_url`) | `backend/db/migrate/*`, `backend/app/models/nutritionist.rb`, `backend/spec/models/nutritionist_spec.rb` |
| 2.3 | Generate ~15 SVG avatars once, commit them | `backend/public/avatars/*.svg` |
| 2.4 | Idempotent seeds: ~15 nutritionists keyed by `license_number`, some without avatar | `backend/db/seeds.rb` |
| 2.5 | Add Alba; `NutritionistSerializer` (`id`, `name`, `title`, `license_number`, `avatar_url` as a full URL) | `backend/Gemfile`, `backend/app/serializers/nutritionist_serializer.rb` |
| 2.6 | rswag request spec first, then `GET /api/v1/nutritionists` sorted by name; swaggerize | `backend/spec/requests/api/v1/nutritionists_spec.rb`, `backend/app/controllers/api/v1/nutritionists_controller.rb`, `backend/config/routes.rb`, `backend/swagger/v1/swagger.yaml` |
| 2.7 | Add TanStack Query and MSW; `getNutritionists()` in the client | `frontend/package.json`, `frontend/src/api/client.js`, `frontend/src/test/**` |
| 2.8 | Tests first, then `NutritionistCard`: avatar (initials fallback), green name, "Dietitian • 2963N", **Schedule appointment** and **Personal page** buttons (`aria-disabled`, "Coming soon"); mobile stack below `md` | `frontend/src/components/NutritionistCard.jsx`, `…/__tests__/NutritionistCard.test.jsx` |
| 2.9 | Tests first, then `SearchPage`: list, 3 skeleton cards while loading, empty state, error + **Try again** | `frontend/src/pages/SearchPage.jsx`, `…/__tests__/SearchPage.test.jsx` |
| 2.10 | README: `db:seed` step | `README.md` |

**Check it yourself:** `cd backend && bin/rails db:seed && bin/rails db:seed`
→ still 15 nutritionists. `/api-docs` → try `GET /api/v1/nutritionists`.
`http://localhost:5173` → 15 cards; stop Rails and reload → error card,
start it and click **Try again** → cards.

## F1.3 — PostGIS · [#13](https://github.com/09barbaras/nutri-challenge/pull/13)

| # | Task | Files |
| --- | --- | --- |
| 3.1 | Switch the `db` image to `postgis/postgis:17-3.5-alpine` (compose and the CI service container) | `docker-compose.yml`, `.github/workflows/backend.yml` |
| 3.2 | Add `activerecord-postgis-adapter`; `adapter: postgis` | `backend/Gemfile`, `backend/config/database.yml` |
| 3.3 | Migration `enable_extension "postgis"` | `backend/db/migrate/*`, `backend/db/schema.rb` (`structure.sql` from F1.6) |
| 3.4 | One spec: `SELECT PostGIS_Version()` returns a version | `backend/spec/db/postgis_spec.rb` |
| 3.5 | README: note the image change (`docker compose down` + `up` to pull it; the old volume works) | `README.md` |

**Check it yourself:** `docker compose up -d db && cd backend && bin/rails db:prepare && bundle exec rspec`
→ green; the backend workflow is green.

## F1.4 — Services & locations · [#14](https://github.com/09barbaras/nutri-challenge/pull/14)

| # | Task | Files |
| --- | --- | --- |
| 4.1 | Model specs first, then `Location` (`name` optional, `address`, `city`, `coords geography(Point, 4326) NOT NULL`, unique `(address, city)`) | `backend/db/migrate/*`, `backend/app/models/location.rb`, `backend/spec/models/location_spec.rb` |
| 4.2 | Model specs first, then `Service` (`nutritionist_id`, `location_id` NOT NULL FKs, `name`, `price_cents`, `currency` default `EUR`, `duration_minutes`; CHECKs `duration_minutes > 0`, `price_cents >= 0`; unique `(nutritionist_id, name)`; indexes on both FKs) | `backend/db/migrate/*`, `backend/app/models/service.rb`, `backend/spec/models/service_spec.rb` |
| 4.3 | Seeds: ~10 locations in ~8 cities (hard-coded coordinates, some shared by several services); 1–4 services per nutritionist, varied names, prices, durations | `backend/db/seeds.rb` |
| 4.4 | Serializers: services (with `price_cents`, `currency`, `duration_minutes`) nested in nutritionists, location nested in each service (`name`, `address`, `city`); no N+1 (`includes`) | `backend/app/serializers/*`, `backend/spec/requests/api/v1/nutritionists_spec.rb`, `backend/swagger/v1/swagger.yaml` |
| 4.5 | Tests first, then the card shows the **first** service: briefcase + name, banknote + `Intl` price, pin + location name/address/city | `frontend/src/components/NutritionistCard.jsx`, `…/__tests__/NutritionistCard.test.jsx` |

**Check it yourself:** `bin/rails db:seed` twice → same counts.
`http://localhost:5173` → cards show a service, price and location, like
the mockup.

## F1.5 — Service dropdown · [#15](https://github.com/09barbaras/nutri-challenge/pull/15)

| # | Task | Files |
| --- | --- | --- |
| 5.1 | Tests first, then `ServiceSelect`: lists the nutritionist's services; changing it switches the price and the location block shown; a single service shows no dropdown chevron | `frontend/src/components/ServiceSelect.jsx`, `frontend/src/components/NutritionistCard.jsx`, `…/__tests__/*` |

**Check it yourself:** pick a nutritionist with several services → choose
another service → price and location change.

## F1.6 — Name/service filter · [#16](https://github.com/09barbaras/nutri-challenge/pull/16)

| # | Task | Files |
| --- | --- | --- |
| 6.1 | Migration: enable `pg_trgm` and `unaccent`; an immutable `unaccent` wrapper; trigram GIN indexes on `unaccent(nutritionists.name)` and `unaccent(services.name)` | `backend/db/migrate/*` |
| 6.2 | Query specs first, then `NutritionistSearch.new(q:).call`: name **or** service, case/accent-insensitive, `%`/`_` escaped, no duplicates, empty `q` → everyone, no-services nutritionists found by name | `backend/app/queries/nutritionist_search.rb`, `backend/spec/queries/nutritionist_search_spec.rb` |
| 6.3 | `?q=` on `GET /api/v1/nutritionists`; request spec; swaggerize | `backend/app/controllers/api/v1/nutritionists_controller.rb`, `backend/spec/requests/**`, `backend/swagger/v1/swagger.yaml` |
| 6.4 | Add React Router: `/` → `SearchPage`, `*` → `NotFoundPage` ("Page not found" + "Back to search") | `frontend/package.json`, `frontend/src/main.jsx`, `frontend/src/App.jsx`, `frontend/src/pages/NotFoundPage.jsx` |
| 6.5 | Tests first, then the name input + orange **Search** button in the band; Enter or click sets `?q=`; the page reads `?q=` and fetches; empty state adds "Try another name or service." | `frontend/src/components/SearchBar.jsx`, `frontend/src/pages/SearchPage.jsx`, `…/__tests__/*` |

**Check it yourself:** search "follow" → only nutritionists with a
matching service; "joao" finds "João"; reload keeps the results; back
button restores the previous search; `/nope` → "Page not found".

## F1.7 — Pagination · [#17](https://github.com/09barbaras/nutri-challenge/pull/17)

| # | Task | Files |
| --- | --- | --- |
| 7.1 | Add Pagy (5 per page, out-of-range page → empty list, not an error) | `backend/Gemfile`, `backend/config/initializers/pagy.rb` |
| 7.2 | Request spec first, then `?page=` and `meta: {page, pages, count, series}` with 7 slots; series mapped to `[1, {current: 2}, 3, "gap", …]`; swaggerize | `backend/app/controllers/api/v1/nutritionists_controller.rb`, `backend/app/serializers/*`, `backend/spec/requests/**`, `backend/swagger/v1/swagger.yaml` |
| 7.3 | Tests first, then `Pagination`: `<` numbers `>`, current on `brand-tint`, gaps, prev/next disabled at the ends, `< 1 >` for one page; `?page=` in the URL; a new search drops `page` | `frontend/src/components/Pagination.jsx`, `frontend/src/pages/SearchPage.jsx`, `…/__tests__/*` |

**Check it yourself:** `http://localhost:5173` → 5 cards and `< 1 2 3 >`;
page 2 → URL has `?page=2`, reload keeps it; search again → back to page 1.

## F1.8 — Distance from Braga · [#19](https://github.com/09barbaras/nutri-challenge/pull/19)

Core: results nearest to Braga first, no location input. The Braga
point is a fixed constant (no API call); F5.1 replaces it with the typed
location.

| # | Task | Files |
| --- | --- | --- |
| 8.1 | Query specs first, then distance in `NutritionistSearch` from Braga: `ST_Distance` to the nearest service's location (found only through a service name → nearest **matching** service), then name; no services → last | `backend/app/queries/nutritionist_search.rb`, `backend/spec/queries/nutritionist_search_spec.rb` |
| 8.2 | Request spec first, then each nutritionist's `services` come nearest to Braga first; found only through a service name → matching services first (`?q=` aware); swagger description | `backend/app/controllers/**`, `backend/app/queries/**`, `backend/spec/requests/**`, `backend/swagger/v1/swagger.yaml` |

**Check it yourself:** `http://localhost:5173` → Braga nutritionists
first, then the farther cities; each card opens on its service nearest
to Braga. Search "follow" → each card opens on its follow-up service,
even when another of its services is nearer. Paging keeps the order.

## F1.9 → F5.1 — Location input (moved to F5)

| # | Task | Files |
| --- | --- | --- |
| 9.1 | Add `geocoder` (Nominatim, `countrycodes: pt`, timeout, User-Agent from `NOMINATIM_USER_AGENT` with a default) and `webmock`; `:test` lookup in specs | `backend/Gemfile`, `backend/config/initializers/geocoder.rb`, `backend/spec/support/**`, `.env.example` |
| 9.2 | `Rails.cache`: `:file_store` in development, `:null_store` in test | `backend/config/environments/*.rb` |
| 9.3 | Specs first, then `Geo::ResolveOrigin.call(input)` → `{name, lat, lng, fallback}`: blank → Braga (no call), found → place, not found / error / timeout → Braga with `fallback: true`; cached 30 days | `backend/app/services/geo/resolve_origin.rb`, `backend/spec/services/geo/resolve_origin_spec.rb` |
| 9.4 | `NutritionistSearch` takes the origin from `ResolveOrigin` instead of the fixed Braga point (F1.8) | `backend/app/queries/nutritionist_search.rb`, `backend/spec/queries/nutritionist_search_spec.rb` |
| 9.5 | `?location=`; response adds `origin` (`name`, `fallback`, plus `query` for the banner) and `distance_km` per nutritionist (null when blank/fallback); request specs; swaggerize | `backend/app/controllers/**`, `backend/app/serializers/*`, `backend/spec/requests/**`, `backend/swagger/v1/swagger.yaml` |
| 9.6 | Tests first, then the location input in the band (part of the same submit); "couldn't find" banner on fallback with input; distance line on cards when a location was found | `frontend/src/components/SearchBar.jsx`, `frontend/src/components/OriginBanner.jsx`, `frontend/src/components/NutritionistCard.jsx`, `…/__tests__/*` |
| 9.7 | README: Nominatim note and `NOMINATIM_USER_AGENT` | `README.md` |

**Check it yourself:** search with location empty → sorted from Braga
(as in F1.8), no banner, no distance; "Lisboa" → order changes, distances shown;
"Atlantis" → "We couldn't find "Atlantis"…" banner, Braga order, no
distance.

## F1.10 → F5.2 — Crosshair (current location, moved to F5)

| # | Task | Files |
| --- | --- | --- |
| 10.1 | API accepts `?lat=&lng=` instead of `?location=` (no geocoding; invalid → Braga fallback); request spec; swaggerize | `backend/app/services/geo/resolve_origin.rb`, `backend/app/controllers/**`, `backend/spec/**`, `backend/swagger/v1/swagger.yaml` |
| 10.2 | Tests first, then the crosshair button: asks the browser for the position, sets `?lat=&lng=` and shows "Current location" in the field; denied/failed → small inline message, nothing else changes | `frontend/src/components/SearchBar.jsx`, `…/__tests__/*` |

**Check it yourself:** click the crosshair → allow → results sorted from
you, with distances; deny → inline message.

---

## Done when

- [x] Every F1.x check above passes and is shown with its output (F1.1–F1.8)
- [x] Side-by-side with mockup 1 at 1280px, differences only as listed
- [x] Backend and frontend workflows green on every sub-step PR
- [x] F1.1–F1.8 PRs merged to `main` with your approval (F1.9 and
      F1.10 moved to F5)
