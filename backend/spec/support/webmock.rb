require "webmock/rspec"

# Specs never reach the internet: an unstubbed HTTP call raises.
WebMock.disable_net_connect!
