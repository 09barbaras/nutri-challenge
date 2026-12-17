module Geo
  # Turns the location a patient typed, or their position (lat/lng from
  # the crosshair), into the Origin a search measures from.
  #
  # A valid position wins and needs no lookup; an invalid one is ignored.
  # Typed location blank → Braga. Not found in Portugal, or Nominatim failing in any
  # way → Braga with fallback: true. Never raises.
  #
  # Only settlements count (cities, towns, villages, parishes): otherwise any
  # shop or restaurant name would be "found".
  #
  # Answers are cached for 30 days, "not found" included; errors aren't, so
  # the next search tries again.
  class ResolveOrigin
    CACHE_TTL = 30.days
    # Nominatim answered, but not with a place (e.g. a JSON error body).
    class NoCoordinates < StandardError; end
    NOMINATIM_PARAMS = { countrycodes: "pt", featureType: "settlement" }.freeze

    def self.call(location:, lat: nil, lng: nil)
      new(location, lat, lng).call
    end

    def initialize(location, lat, lng)
      @query = location.to_s.strip.presence
      @position = position(lat, lng)
    end

    def call
      return Origin.new(query: nil, name: "Current location", **@position, fallback: false) if @position
      return Origin::BRAGA unless @query

      place = lookup
      return Origin.braga(query: @query, fallback: true) unless place

      Origin.new(query: @query, **place, fallback: false)
    # Anything at all (timeouts, HTTP and TLS errors, odd answers): the
    # search must still work, so it falls back to Braga.
    rescue StandardError => e
      Rails.logger.warn("Geo::ResolveOrigin: #{e.class} for #{@query.inspect}")
      Origin.braga(query: @query, fallback: true)
    end

    private

    # { lat:, lng: } when both are numbers in range, else nil.
    def position(lat, lng)
      lat = Float(lat, exception: false)
      lng = Float(lng, exception: false)
      return unless lat&.between?(-90, 90) && lng&.between?(-180, 180)

      { lat:, lng: }
    end

    # { name:, lat:, lng: }, or nil when not found (cached too).
    def lookup
      Rails.cache.fetch(cache_key, expires_in: CACHE_TTL) do
        result = Geocoder.search(@query, params: NOMINATIM_PARAMS).first
        next unless result
        # Raising (not returning nil) keeps a bad answer out of the cache.
        raise NoCoordinates if result.coordinates.compact.size != 2

        { name: name_of(result), lat: result.latitude, lng: result.longitude }
      end
    end

    def cache_key
      "geo/origin/v1/#{@query.squish.downcase}"
    end

    # "Lisboa" rather than "Lisboa, Portugal".
    def name_of(result)
      result.data["name"].presence || result.display_name.to_s.split(",").first.to_s.strip
    end
  end
end
