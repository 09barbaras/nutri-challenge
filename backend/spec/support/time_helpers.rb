RSpec.configure do |config|
  # travel_to / freeze_time for specs that depend on "now" (slot rules).
  config.include ActiveSupport::Testing::TimeHelpers
end
