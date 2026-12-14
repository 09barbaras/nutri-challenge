require "rails_helper"

RSpec.describe Location, type: :model do
  subject { build(:location) }

  it { is_expected.to have_many(:services).dependent(:restrict_with_error) }
  it { is_expected.to validate_presence_of(:address) }
  it { is_expected.to validate_presence_of(:city) }
  it { is_expected.to validate_presence_of(:coords) }
  it { is_expected.to validate_uniqueness_of(:address).scoped_to(:city) }
  it { is_expected.to have_db_index([ :address, :city ]).unique }

  it "allows a missing name" do
    expect(build(:location, name: nil)).to be_valid
  end

  it "stores coords as a geographic point" do
    point = RGeo::Geographic.spherical_factory(srid: 4326).point(-8.4265, 41.5503)
    location = create(:location, coords: point)

    coords = location.reload.coords
    expect(coords.longitude).to be_within(1e-6).of(-8.4265)
    expect(coords.latitude).to be_within(1e-6).of(41.5503)
    expect(coords.srid).to eq(4326)
  end
end
