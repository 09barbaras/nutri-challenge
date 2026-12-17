require "rails_helper"

RSpec.describe Geo::ResolveOrigin do
  let(:nominatim) { %r{\Ahttps://nominatim\.openstreetmap\.org/search} }
  let(:lisboa) do
    [ { "lat" => "38.7077507", "lon" => "-9.1365919", "name" => "Lisboa",
        "display_name" => "Lisboa, Portugal" } ]
  end

  # The real Nominatim lookup; webmock answers the HTTP. (Runs after the
  # global before that sets :test, which the next example sets again.)
  before { Geocoder.configure(lookup: :nominatim) }

  def stub_nominatim(body)
    stub_request(:get, nominatim).to_return(
      status: 200, body: body.to_json, headers: { "Content-Type" => "application/json" }
    )
  end

  def expect_braga(origin, query:, fallback:)
    expect(origin).to have_attributes(
      query:, fallback:, name: "Braga", lat: Geo::Origin::BRAGA.lat, lng: Geo::Origin::BRAGA.lng
    )
    expect(origin).to be_braga
  end

  describe "blank input" do
    it "is Braga without a lookup or a banner", :aggregate_failures do
      [ nil, "", "   " ].each do |input|
        expect_braga(described_class.call(location: input), query: nil, fallback: false)
      end
      expect(a_request(:get, nominatim)).not_to have_been_made
    end
  end

  describe "the patient's position (lat and lng)" do
    it "is that point, without a lookup" do
      origin = described_class.call(location: nil, lat: 41.1579, lng: -8.6291)

      expect(origin).to have_attributes(
        query: nil, name: "Current location", lat: 41.1579, lng: -8.6291, fallback: false
      )
      expect(origin).not_to be_braga
      expect(a_request(:get, nominatim)).not_to have_been_made
    end

    it "parses the strings a query string sends" do
      expect(described_class.call(location: nil, lat: "41.1579", lng: "-8.6291"))
        .to have_attributes(lat: 41.1579, lng: -8.6291, name: "Current location")
    end

    it "wins over a typed location" do
      origin = described_class.call(location: "Lisboa", lat: "41.1579", lng: "-8.6291")

      expect(origin.name).to eq("Current location")
      expect(a_request(:get, nominatim)).not_to have_been_made
    end

    it "is Braga without a banner when missing or invalid", :aggregate_failures do
      [
        [ "41.1", nil ], [ nil, "-8.6" ], [ "abc", "-8.6" ], [ "91", "-8.6" ],
        [ "41.1", "-181" ], [ "NaN", "-8.6" ], [ "", "" ]
      ].each do |lat, lng|
        expect_braga(described_class.call(location: nil, lat:, lng:), query: nil, fallback: false)
      end
    end
  end

  describe "a place Nominatim finds" do
    before { stub_nominatim(lisboa) }

    it "is that place, with the trimmed query" do
      origin = described_class.call(location: "  Lisboa ")

      expect(origin).to have_attributes(
        query: "Lisboa", name: "Lisboa", lat: 38.7077507, lng: -9.1365919, fallback: false
      )
      expect(origin).not_to be_braga
    end

    it "asks Nominatim for settlements in Portugal, in Portuguese, with our User-Agent" do
      described_class.call(location: "Lisboa")

      expect(
        a_request(:get, nominatim)
          .with(query: hash_including("q" => "Lisboa", "countrycodes" => "pt", "featureType" => "settlement",
                                      "accept-language" => "pt"),
                headers: { "User-Agent" => %r{\Anutri-challenge} })
      ).to have_been_made.once
    end

    it "uses the first part of display_name when there is no name" do
      stub_nominatim([ lisboa.first.except("name").merge("display_name" => "Rua Augusta, Lisboa, Portugal") ])

      expect(described_class.call(location: "Rua Augusta").name).to eq("Rua Augusta")
    end
  end

  describe "a place Nominatim doesn't find" do
    before { stub_nominatim([]) }

    it "is Braga with the banner" do
      expect_braga(described_class.call(location: "Atlantis"), query: "Atlantis", fallback: true)
    end
  end

  describe "Nominatim failing" do
    {
      "a timeout" => ->(stub) { stub.to_timeout },
      "a 500" => ->(stub) { stub.to_return(status: 500, body: "<html>error</html>") },
      "a 429" => ->(stub) { stub.to_return(status: 429, body: "") },
      "a connection error" => ->(stub) { stub.to_raise(SocketError) },
      "a TLS error" => ->(stub) { stub.to_raise(OpenSSL::SSL::SSLError) },
      "a 502 with a JSON error body" => lambda { |stub|
        stub.to_return(status: 502, body: { error: "Bad gateway" }.to_json,
                       headers: { "Content-Type" => "application/json" })
      }
    }.each do |failure, respond|
      it "is Braga with the banner on #{failure}, never raising" do
        respond.call(stub_request(:get, nominatim))

        expect_braga(described_class.call(location: "Lisboa"), query: "Lisboa", fallback: true)
      end
    end
  end

  describe "caching" do
    # Specs use :null_store; these examples need a real one.
    let(:cache) { ActiveSupport::Cache::MemoryStore.new }

    before { allow(Rails).to receive(:cache).and_return(cache) }

    it "caches a found place, the same entry for any spacing or case" do
      stub_nominatim(lisboa)

      described_class.call(location: "Lisboa ")
      origin = described_class.call(location: "lisboa")

      expect(a_request(:get, nominatim)).to have_been_made.once
      expect(origin).to have_attributes(query: "lisboa", name: "Lisboa", fallback: false)
    end

    it "caches a place not found" do
      stub_nominatim([])

      2.times { described_class.call(location: "Atlantis") }

      expect(a_request(:get, nominatim)).to have_been_made.once
    end

    it "doesn't cache an error, so the next search tries again" do
      stub_request(:get, nominatim).to_timeout.then
        .to_return(status: 200, body: lisboa.to_json, headers: { "Content-Type" => "application/json" })

      expect(described_class.call(location: "Lisboa").fallback).to be(true)
      expect(described_class.call(location: "Lisboa").fallback).to be(false)
      expect(a_request(:get, nominatim)).to have_been_made.twice
    end

    it "doesn't cache an answer without coordinates" do
      stub_request(:get, nominatim)
        .to_return(status: 502, body: { error: "Bad gateway" }.to_json,
                   headers: { "Content-Type" => "application/json" }).then
        .to_return(status: 200, body: lisboa.to_json, headers: { "Content-Type" => "application/json" })

      expect(described_class.call(location: "Lisboa").fallback).to be(true)
      expect(described_class.call(location: "Lisboa")).to have_attributes(name: "Lisboa", fallback: false)
    end

    it "keeps an entry for 30 days" do
      stub_nominatim(lisboa)

      described_class.call(location: "Lisboa")
      travel(29.days) { described_class.call(location: "Lisboa") }
      travel(31.days) { described_class.call(location: "Lisboa") }

      expect(a_request(:get, nominatim)).to have_been_made.twice
    end
  end
end
