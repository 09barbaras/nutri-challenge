# Specs use Geocoder's :test lookup: stub a place with
# Geocoder::Lookup::Test.add_stub("Lisboa", [{ ... }]). Unstubbed input finds
# nothing. Specs of the real Nominatim lookup switch to it and use webmock.
RSpec.configure do |config|
  config.before do
    Geocoder.configure(lookup: :test)
    Geocoder::Lookup::Test.set_default_stub([])
  end

  config.after do
    Geocoder::Lookup::Test.reset
  end
end
