require "rails_helper"

RSpec.describe Patient, type: :model do
  subject { build(:patient) }

  it { is_expected.to have_many(:appointment_requests).dependent(:restrict_with_error) }

  it { is_expected.to validate_presence_of(:name) }
  it { is_expected.to validate_length_of(:name).is_at_most(100) }
  it { is_expected.to validate_presence_of(:email) }
  it { is_expected.to have_db_index(:email).unique }

  it "stores the email stripped and lowercased" do
    expect(Patient.new(email: "  Ana.Silva@Example.COM ").email).to eq("ana.silva@example.com")
  end

  it "rejects an invalid email" do
    patient = build(:patient, email: "not-an-email")

    expect(patient).not_to be_valid
    expect(patient.errors[:email]).to include("is invalid")
  end

  it "reports only one error for a blank email" do
    patient = build(:patient, email: "")

    patient.valid?
    expect(patient.errors[:email]).to eq([ "can't be blank" ])
  end

  it "treats emails differing only in case as the same patient" do
    create(:patient, email: "ana@example.com")

    expect(build(:patient, email: "ANA@example.com")).not_to be_valid
  end

  describe "database constraints" do
    it "rejects a duplicate email" do
      create(:patient, email: "ana@example.com")

      expect { build(:patient, email: "ana@example.com").save(validate: false) }
        .to raise_error(ActiveRecord::RecordNotUnique)
    end
  end
end
