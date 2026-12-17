module Geo
  # The point a search measures distances from.
  #
  # query: what the patient typed, trimmed (nil when blank).
  # fallback: true only when a typed location couldn't be found, so the
  # search fell back to Braga (the UI shows a banner).
  Origin = Data.define(:query, :name, :lat, :lng, :fallback) do
    # The brief's default location, when none (or an invalid one) is given.
    def self.braga(query: nil, fallback: false)
      new(query:, name: "Braga", lat: 41.5503, lng: -8.42, fallback:)
    end

    # The patient's own position (the crosshair): nothing typed, no lookup.
    # Named in the request's language; never cached, so that's safe.
    def self.current(lat:, lng:)
      new(query: nil, name: I18n.t("geo.current_location"), lat:, lng:, fallback: false)
    end

    # Searching from Braga by default (nothing given, or not found): the
    # UI shows no distances then.
    def braga?
      lat == Origin::BRAGA.lat && lng == Origin::BRAGA.lng
    end

    # PostGIS EWKT, for ST_GeogFromText.
    def to_ewkt
      "SRID=4326;POINT(#{lng} #{lat})"
    end
  end

  Origin::BRAGA = Origin.braga
end
