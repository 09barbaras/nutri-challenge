require "rails_helper"

RSpec.describe ServiceSerializer do
  subject(:json) { described_class.new(service).to_h }

  let(:location) { create(:location, name: "Clínica Braga", address: "Rua do Souto 1", city: "Braga") }
  let(:service) do
    create(:service, location: location, name: "Follow-up", price_cents: 3000, currency: "EUR", duration_minutes: 30)
  end

  it "returns the service fields and its location" do
    expect(json).to eq(
      "id" => service.id,
      "name" => "Follow-up",
      "price_cents" => 3000,
      "currency" => "EUR",
      "duration_minutes" => 30,
      "location" => { "name" => "Clínica Braga", "address" => "Rua do Souto 1", "city" => "Braga" }
    )
  end

  it "returns a null location name when it has none" do
    location.update!(name: nil)

    expect(json["location"]["name"]).to be_nil
  end
end
