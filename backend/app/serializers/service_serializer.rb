class ServiceSerializer
  include Alba::Resource

  attributes :id, :name, :price_cents, :currency, :duration_minutes

  one :location, resource: LocationSerializer
end
