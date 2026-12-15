require "rails_helper"

RSpec.describe ReplacedRequestSerializer do
  subject(:json) { described_class.new(request).to_h }

  let(:nutritionist) { create(:nutritionist, name: "Rui Almeida") }
  let(:request) do
    create(:appointment_request, service: create(:service, nutritionist:),
                                 starts_at: Time.zone.local(2026, 12, 15, 9, 0),
                                 ends_at: Time.zone.local(2026, 12, 15, 9, 45))
  end

  it "returns who and when, with the Lisbon time in ISO-8601" do
    expect(json).to eq(
      "nutritionist_id" => nutritionist.id,
      "nutritionist_name" => "Rui Almeida",
      "starts_at" => "2026-12-15T09:00:00+00:00"
    )
  end
end
