require "rails_helper"

RSpec.describe Nutritionist, type: :model do
  subject { build(:nutritionist) }

  it { is_expected.to have_many(:services).dependent(:restrict_with_error) }
  it { is_expected.to have_many(:appointment_requests).dependent(:restrict_with_error) }
  it { is_expected.to validate_presence_of(:name) }
  it { is_expected.to validate_presence_of(:title) }
  it { is_expected.to validate_presence_of(:license_number) }
  it { is_expected.to validate_uniqueness_of(:license_number) }
  it { is_expected.to have_db_index(:license_number).unique }

  it "allows a missing avatar_url" do
    expect(build(:nutritionist, avatar_url: nil)).to be_valid
  end

  describe "#avatar_url_from" do
    it "prefixes the stored path with the base URL" do
      nutritionist = build(:nutritionist, avatar_url: "/avatars/ana.jpg")

      expect(nutritionist.avatar_url_from("http://api.test")).to eq("http://api.test/avatars/ana.jpg")
    end

    it "is nil without an avatar" do
      expect(build(:nutritionist, avatar_url: nil).avatar_url_from("http://api.test")).to be_nil
    end
  end
end
