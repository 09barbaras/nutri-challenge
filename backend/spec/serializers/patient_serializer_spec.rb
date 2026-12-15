require "rails_helper"

RSpec.describe PatientSerializer do
  it "returns the patient's name and email" do
    patient = create(:patient, name: "Ana Silva", email: "ana@example.com")

    expect(described_class.new(patient).to_h).to eq("name" => "Ana Silva", "email" => "ana@example.com")
  end
end
