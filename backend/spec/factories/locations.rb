FactoryBot.define do
  factory :location do
    name { "Clínica Braga" }
    sequence(:address) { |n| "Rua do Souto #{n}" }
    city { "Braga" }
    coords { RGeo::Geographic.spherical_factory(srid: 4326).point(-8.4265, 41.5503) }
  end
end
