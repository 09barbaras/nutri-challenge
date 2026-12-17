# Nominatim (OpenStreetMap): no key, max 1 request/second, and an
# identifying User-Agent (https://operations.osmfoundation.org/policies/nominatim/).
# Geo::ResolveOrigin is the only caller; it caches the answers and falls back to
# Braga on any error.
Geocoder.configure(
  lookup: :nominatim,
  timeout: 3,
  units: :km,
  # Portuguese place names ("Lisboa", not "Lisbon"), as in the seeds.
  language: :pt,
  http_headers: {
    "User-Agent" => ENV.fetch(
      "NOMINATIM_USER_AGENT", "nutri-challenge (https://github.com/09barbaras/nutri-challenge)"
    )
  },
  # Raise on timeouts and HTTP errors instead of returning [], so an outage
  # isn't mistaken for "not found" (which is cached).
  always_raise: :all
)
