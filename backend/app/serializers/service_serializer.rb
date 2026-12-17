class ServiceSerializer
  include Alba::Resource

  attributes :id, :name, :price_cents, :currency, :duration_minutes

  # Only in a search (the controller passes the origin): km to the origin,
  # null when searching from Braga by default (the UI shows no distance).
  attribute :distance_km, if: proc { params.key?(:origin) } do |service|
    (service.distance_meters / 1000.0).round(1) unless params[:origin].braga?
  end

  one :location, resource: LocationSerializer
end
