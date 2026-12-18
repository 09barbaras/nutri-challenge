require "rails_helper"

RSpec.describe Service, type: :model do
  subject { build(:service) }

  it { is_expected.to belong_to(:nutritionist) }
  it { is_expected.to belong_to(:location) }
  it { is_expected.to have_many(:appointment_requests).dependent(:restrict_with_error) }

  it { is_expected.to validate_presence_of(:name) }
  it { is_expected.to validate_presence_of(:currency) }
  it { is_expected.to validate_uniqueness_of(:name).scoped_to(:nutritionist_id) }
  it { is_expected.to have_db_index([ :nutritionist_id, :name ]).unique }
  it { is_expected.to have_db_index(:location_id) }

  it { is_expected.to validate_numericality_of(:price_cents).only_integer.is_greater_than_or_equal_to(0) }
  it { is_expected.to validate_numericality_of(:duration_minutes).only_integer.is_greater_than(0) }

  it "defaults currency to EUR" do
    expect(Service.new.currency).to eq("EUR")
  end

  describe "#ends_at_for" do
    it "adds the service's duration to the start" do
      starts_at = Time.zone.local(2026, 12, 21, 10, 0)

      expect(build(:service, duration_minutes: 45).ends_at_for(starts_at)).to eq(starts_at + 45.minutes)
    end
  end

  describe "database constraints" do
    let(:service) { create(:service) }

    it "rejects a zero duration" do
      expect { service.update_column(:duration_minutes, 0) }
        .to raise_error(ActiveRecord::StatementInvalid, /duration_minutes/)
    end

    it "rejects a negative price" do
      expect { service.update_column(:price_cents, -1) }
        .to raise_error(ActiveRecord::StatementInvalid, /price_cents/)
    end
  end
end
