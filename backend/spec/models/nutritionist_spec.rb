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
end
