require "rails_helper"

RSpec.describe AppointmentRequestSerializer do
  subject(:json) { described_class.new(request).to_h }

  let(:patient) { create(:patient, name: "Ana Silva", email: "ana@example.com") }
  let(:service) { create(:service, duration_minutes: 45) }
  let(:request) do
    create(:appointment_request, patient:, service:,
                                 starts_at: Time.zone.local(2026, 7, 1, 10, 30),
                                 ends_at: Time.zone.local(2026, 7, 1, 11, 15))
  end

  it "returns the request with Lisbon times in ISO-8601 and the patient" do
    expect(json).to eq(
      "id" => request.id,
      "status" => "pending",
      "starts_at" => "2026-07-01T10:30:00+01:00",
      "ends_at" => "2026-07-01T11:15:00+01:00",
      "service_id" => service.id,
      "nutritionist_id" => service.nutritionist_id,
      "patient" => { "name" => "Ana Silva", "email" => "ana@example.com" }
    )
  end
end
