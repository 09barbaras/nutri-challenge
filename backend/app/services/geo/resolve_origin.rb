module Geo
  # Turns the location a patient typed into the Origin a search measures
  # from. Blank → Braga. Not found in Portugal, or Nominatim failing in any
  # way → Braga with fallback: true. Never raises.
  #
  # Only settlements count (cities, towns, villages, parishes): otherwise any
  # shop or restaurant name would be "found".
  #
  # Answers are cached for 30 days, "not found" included; errors aren't, so
  # the next search tries again.
  class ResolveOrigin
    CACHE_TTL = 30.days
    ERRORS = [ Geocoder::Error, Timeout::Error, SocketError, SystemCallError ].freeze
    NOMINATIM_PARAMS = { countrycodes: "pt", featureType: "settlement" }.freeze

    def self.call(location)
      new(location).call
    end

    def initialize(location)
      @query = location.to_s.strip.presence
    end

    def call
      return Origin::BRAGA unless @query

      place = lookup
      return Origin.braga(query: @query, fallback: true) unless place

      Origin.new(query: @query, **place, fallback: false)
    rescue *ERRORS => e
      Rails.logger.warn("Geo::ResolveOrigin: #{e.class} for #{@query.inspect}")
      Origin.braga(query: @query, fallback: true)
    end

    private

    # { name:, lat:, lng: }, or nil when not found (cached too).
    def lookup
      Rails.cache.fetch(cache_key, expires_in: CACHE_TTL) do
        result = Geocoder.search(@query, params: NOMINATIM_PARAMS).first
        result && { name: name_of(result), lat: result.latitude, lng: result.longitude }
      end
    end

    def cache_key
      "geo/origin/v1/#{@query.squish.downcase}"
    end

    # "Lisboa" rather than "Lisboa, Portugal".
    def name_of(result)
      result.data["name"].presence || result.display_name.split(",").first.strip
    end
  end
end
