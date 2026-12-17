# F5 — Location (extra mile)

Status: **done** (F5.1–F5.3) · One branch and PR per sub-step:
`f5.1-geocoding-api`, `f5.2-location-input`, `f5.3-crosshair`, each
branched from `main` after the previous one is merged. **Tests first**
for every behaviour change.

Starting point: the F1.9 and F1.10 task lists in
[`F1-search.md`](F1-search.md). This doc supersedes them.

## Goal

A patient can search near a typed place or near where they are, and
sees how far each service is. The brief's rule stays the backbone:
**no location or an invalid one → Braga.** Every merge keeps the
challenge ready to submit: CI (backend, frontend, E2E) green, `docker
compose up --build` works, the README is current.

**Acceptance criteria**

- Location blank → Braga order, no banner, no distances (as today).
- "Lisboa" → Lisboa order, a distance on each card's service.
- "Atlantis" → the "couldn't find" banner, Braga order, no distances.
- Nominatim down, slow or rate-limiting → Braga, never a 500.
- Crosshair → the browser asks for permission on the first click;
  allowed → sorted from the patient's position, with distances.
- No spec reaches the internet.

## Decisions (from the F5 grilling)

| # | Decision |
| --- | --- |
| Submit | One Search button (or Enter in either field) submits both fields: `?q=&location=`. A new search drops `page` |
| Fallback | Blank or invalid location → **Braga** (fixed coordinates, no API call) |
| Banner | Only when a **typed** location wasn't found: *We couldn't find "Atlantis". Showing results near Braga.* Full width above the cards, `brand-tint` background, `brand-text` icon and text, no close button; gone on the next search |
| Distance | Per **service** (`distance_km` on each service), so the card's line follows the service dropdown: *Porto · 3.2 km*. One decimal below 10 km, whole number from 10 km. `null` (nothing shown) when the origin is Braga, by default or by fallback. The nutritionist's own distance stays internal (sorting) |
| Origin in the API | `meta.origin = {query, name, fallback}`: `query` = trimmed input or `null`; `name` = place used; `fallback` = `true` only when a typed location wasn't found. No `lat`/`lng` |
| Nominatim | `geocoder` gem, `countrycodes: pt`, **settlements only** (`featureType=settlement`: cities, towns, villages, parishes), Portuguese names (`language: :pt`), timeout 3 s. User-Agent `nutri-challenge (https://github.com/09barbaras/nutri-challenge)`, overridable with `NOMINATIM_USER_AGENT`. No throttle of our own: the cache absorbs repeats; error, timeout or 429 → Braga with `fallback: true` |
| Cache store | `:redis_cache_store` on the compose Redis in development (adds the `redis` gem), in its own db: `REDIS_CACHE_URL`, default `redis://localhost:6379/1` (compose: `redis://redis:6379/1`; Sidekiq keeps db 0). Test stays `:null_store` |
| Caching | `ResolveOrigin` does its own `Rails.cache.fetch`. Key `geo/origin/v1/<input squished and downcased>`. 30 days for found **and** not-found results; errors and timeouts are not cached |
| GiST index | `add_index :locations, :coords, using: :gist` in F5.1. Documented honestly: standard for a geography column and ready for radius/KNN queries; it does **not** speed up today's `MIN(ST_Distance)` ordering over ~10 rows |
| Crosshair | Click → `navigator.geolocation.getCurrentPosition` (8 s timeout), **only on click**, never on load; the browser shows its own permission prompt the first time. Allowed → field shows *Current location*, search runs at once with `?lat=&lng=` rounded to 4 decimals. Typing in the field drops `lat`/`lng`. API: both numeric and in range → origin named *Current location*, with distances; missing or invalid → Braga silently; no geocoding call |
| Crosshair errors | Inline under the field. Denied → *Location access is blocked. Allow it in your browser settings to use your location.* Unavailable or timeout → *We couldn't get your location. Try again or type a city.* Nothing else changes |
| Look | Location field between the name input and Search (mockup band), same style as the name input, placeholder *Location* (as in the mockups), a pin on the right that the crosshair replaces in F5.3 |
| Backend tests | Request and query specs: Geocoder `:test` lookup ("Lisboa" → found, "Atlantis" → `[]`, default `[]`). `ResolveOrigin` spec: real `:nominatim` lookup with `webmock` (User-Agent, `countrycodes=pt`, timeout, 500, 429, caching with a `:memory_store` swapped in). `WebMock.disable_net_connect!` everywhere |
| Frontend tests | Extend the existing component tests: `formatDistance` util, `SearchBar`, `NutritionistCard`, `SearchPage` (MSW returns `meta.origin`); new `OriginBanner` test |
| E2E | Unchanged. The flows run with the location blank (Braga, no network). No typed-location flow (it would hit the real Nominatim from CI), no crosshair flow |
| Settlements only | Found while building F5.1: with any match, "Atlantis" found a restaurant and "Gotham" a barbershop. Only settlements count, so "not found" is predictable; streets and postcodes fall back to Braga |
| Split | Three PRs: API first (checkable with `curl`), then the input, then the crosshair |

## Still open

Nothing.

---

## F5.1 — Geocoding API ✅ · [#47](https://github.com/09barbaras/nutri-challenge/pull/47)

The UI doesn't change; the API takes `?location=`.

| # | Task | Files |
| --- | --- | --- |
| 1.1 | Add `webmock` (test group) with `WebMock.disable_net_connect!`; existing specs stay green | `backend/Gemfile`, `backend/Gemfile.lock`, `backend/spec/spec_helper.rb` or `backend/spec/support/webmock.rb` |
| 1.2 | Add `geocoder`: Nominatim, `countrycodes: pt`, timeout 3 s, User-Agent from `NOMINATIM_USER_AGENT` with the default; `:test` lookup in specs | `backend/Gemfile`, `backend/config/initializers/geocoder.rb`, `backend/spec/support/geocoder.rb`, `.env.example` |
| 1.3 | Add `redis`; `:redis_cache_store` in development from `REDIS_CACHE_URL` (db 1); compose sets it for `api` | `backend/Gemfile`, `backend/config/environments/development.rb`, `docker-compose.yml`, `.env.example` |
| 1.4 | Specs first, then `Geo::ResolveOrigin.call(location:)` → `{query, name, lat, lng, fallback}`: blank → Braga, no call; found → place; not found / error / timeout / 429 → Braga, `fallback: true`; cache rules as decided. The Braga constant moves here | `backend/app/services/geo/resolve_origin.rb`, `backend/spec/services/geo/resolve_origin_spec.rb`, `backend/app/queries/nutritionist_search.rb` |
| 1.5 | GiST index on `locations.coords` | `backend/db/migrate/*`, `backend/db/structure.sql` |
| 1.6 | Query specs first, then `NutritionistSearch` takes an origin point instead of the fixed Braga point; per-service distance exposed for serialization | `backend/app/queries/nutritionist_search.rb`, `backend/spec/queries/nutritionist_search_spec.rb` |
| 1.7 | Request specs first, then `?location=`; `meta.origin = {query, name, fallback}`; `distance_km` per service (`null` when Braga); swaggerize | `backend/app/controllers/api/v1/nutritionists_controller.rb`, `backend/app/serializers/*`, `backend/spec/requests/**`, `backend/swagger/v1/swagger.yaml` |
| 1.8 | README: Nominatim and its usage policy, `NOMINATIM_USER_AGENT`, the Redis cache, the GiST note (replaces "noted for F5"); PLAN marks F5.1 done | `README.md`, `docs/PLAN.md`, this doc |

**Check it yourself:** `docker compose up --build`, then
`curl 'localhost:3000/api/v1/nutritionists?location=Lisboa' | jq .meta.origin`
→ `{"query":"Lisboa","name":"Lisboa",…,"fallback":false}` and Lisboa
first with `distance_km`; `?location=Atlantis` → `fallback: true`, Braga
order, `distance_km: null`; no `location` → as today. The UI at
`http://localhost:5173` looks the same.

## F5.2 — Location input ✅ · [#48](https://github.com/09barbaras/nutri-challenge/pull/48)

| # | Task | Files |
| --- | --- | --- |
| 2.1 | Tests first, then `formatDistance(km)` → *0.8 km* / *45 km* / `""` for `null` | `frontend/src/utils/formatDistance.js`, `frontend/src/utils/__tests__/formatDistance.test.js` |
| 2.2 | Tests first, then the location field in `SearchBar` (pin on the right, placeholder *Location*), submitted with `q`; `?location=` round-trips; a new search drops `page` | `frontend/src/components/SearchBar.jsx`, `frontend/src/pages/SearchPage.jsx`, `…/__tests__/*` |
| 2.3 | Tests first, then `OriginBanner` above the cards when `meta.origin.fallback` | `frontend/src/components/OriginBanner.jsx`, `frontend/src/pages/SearchPage.jsx`, `…/__tests__/*` |
| 2.4 | Tests first, then the card's distance line follows the service dropdown; hidden when `null` | `frontend/src/components/NutritionistCard.jsx`, `…/__tests__/*` |
| 2.5 | E2E still green with the location blank; README screenshot of the search page if the band changed visibly; PLAN marks F5.2 done | `README.md`, `docs/PLAN.md`, this doc |

**Check it yourself:** `docker compose up --build`, then
`http://localhost:5173`: location empty → Braga order, no banner, no
distance; "Lisboa" → order changes, *Lisboa · 1.2 km*-style lines that
change with the dropdown; "Atlantis" → the banner, Braga order, no
distance; reload keeps both fields.

## F5.3 — Crosshair ✅ · [#49](https://github.com/09barbaras/nutri-challenge/pull/49)

| # | Task | Files |
| --- | --- | --- |
| 3.1 | Specs first, then `ResolveOrigin` and the controller accept `lat`/`lng`: both numeric and in range → *Current location*, no geocoding; invalid → Braga, `fallback: false`; swaggerize | `backend/app/services/geo/resolve_origin.rb`, `backend/app/controllers/api/v1/nutritionists_controller.rb`, `backend/spec/**`, `backend/swagger/v1/swagger.yaml` |
| 3.2 | Tests first (stubbed `navigator.geolocation`), then the crosshair button inside the field, replacing the pin: allow → *Current location* + search with rounded `lat`/`lng`; typing drops them; the two error messages | `frontend/src/components/SearchBar.jsx`, `frontend/src/pages/SearchPage.jsx`, `…/__tests__/*` |
| 3.3 | README: the permission prompt and the https/localhost requirement; PLAN marks F5 done | `README.md`, `docs/PLAN.md`, this doc |

**Check it yourself:** `http://localhost:5173` → click the crosshair →
the browser asks → Allow → results sorted from you, with distances;
Block (or reset the permission and block) → the "blocked" message,
results unchanged.

---

## Done when

- [x] Every F5.x check above passes and is shown with its output
- [x] Backend, frontend and E2E workflows green on every sub-step PR
- [x] F5.1–F5.3 PRs merged to `main` with your approval
