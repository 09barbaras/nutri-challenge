require "rails_helper"

RSpec.describe NutritionistSearch do
  def search(q)
    described_class.new(q:).call
  end

  let!(:joao) { create(:nutritionist, name: "João Silva") }
  let!(:ana) { create(:nutritionist, name: "Ana Costa") }
  let!(:rui) { create(:nutritionist, name: "Rui Lopes") }

  before do
    create(:service, nutritionist: joao, name: "First consultation")
    create(:service, nutritionist: ana, name: "Follow-up consultation")
    create(:service, nutritionist: ana, name: "Follow-up online")
  end

  it "returns everyone, by name, when q is empty" do
    expect(search(nil)).to eq([ ana, joao, rui ])
    expect(search("")).to eq([ ana, joao, rui ])
    expect(search("   ")).to eq([ ana, joao, rui ])
  end

  it "matches a substring of the nutritionist's name" do
    expect(search("silv")).to eq([ joao ])
  end

  it "matches a substring of any service name" do
    expect(search("follow")).to eq([ ana ])
  end

  it "matches name or service in one search" do
    create(:service, nutritionist: rui, name: "Silva method")
    expect(search("silva")).to eq([ joao, rui ])
  end

  it "ignores case" do
    expect(search("FOLLOW-UP")).to eq([ ana ])
  end

  it "ignores accents in the term and in the data" do
    expect(search("joao")).to eq([ joao ])
    expect(search("JOÃO")).to eq([ joao ])
    expect(search("Ána")).to eq([ ana ])
  end

  it "returns a nutritionist once when several services match" do
    expect(search("consultation")).to eq([ ana, joao ])
  end

  it "finds a nutritionist with no services by name" do
    expect(search("rui")).to eq([ rui ])
  end

  it "treats % and _ as literal characters" do
    expect(search("%")).to be_empty
    expect(search("_")).to be_empty
    create(:service, nutritionist: rui, name: "Diet 100%")
    expect(search("100%")).to eq([ rui ])
  end

  it "returns no one when nothing matches" do
    expect(search("xyz")).to be_empty
  end

  describe "distance" do
    def location_at(city, lng, lat)
      create(:location, city:, coords: RGeo::Geographic.spherical_factory(srid: 4326).point(lng, lat))
    end

    let(:braga) { location_at("Braga", -8.4220, 41.5470) }
    let(:porto) { location_at("Porto", -8.6291, 41.1579) }
    let(:lisboa) { location_at("Lisboa", -9.1393, 38.7223) }

    # Fresh nutritionists, so the ones above (at the factory's Braga
    # point) don't get in the way.
    before do
      Service.delete_all
      Nutritionist.delete_all
    end

    describe "from Braga (the default)" do
      def nutritionist(name, *services)
        create(:nutritionist, name:).tap do |n|
          services.each { |service_name, location| create(:service, nutritionist: n, name: service_name, location:) }
        end
      end

      it "sorts nearest first, by the nearest of each nutritionist's services" do
        lisbon = nutritionist("Alice", [ "First appointment", lisboa ])
        oporto = nutritionist("Bruno", [ "First appointment", porto ])
        both = nutritionist("Zé", [ "First appointment", lisboa ], [ "Follow-up", braga ])

        expect(search(nil)).to eq([ both, oporto, lisbon ])
      end

      it "breaks distance ties by name" do
        carla = nutritionist("Carla", [ "First appointment", braga ])
        bia = nutritionist("Bia", [ "Follow-up", braga ])

        expect(search(nil)).to eq([ bia, carla ])
      end

      # Without a unique last key, Postgres may return ties in a different
      # order on each page's query, repeating or skipping someone.
      it "breaks distance and name ties by id" do
        first = nutritionist("Bia", [ "First appointment", braga ])
        second = nutritionist("Bia", [ "Follow-up", braga ])
        first.touch # its new row version now sits after second's on disk

        expect(search(nil)).to eq([ first, second ])
      end

      it "puts nutritionists with no services last" do
        none = nutritionist("Aaron")
        far = nutritionist("Zoe", [ "First appointment", lisboa ])

        expect(search(nil)).to eq([ far, none ])
        expect(search("a")).to eq([ far, none ])
      end

      it "measures to the nearest matching service when the term matches a service" do
        ana = nutritionist("Ana", [ "Follow-up", lisboa ], [ "First appointment", braga ])
        rui = nutritionist("Rui", [ "Follow-up", porto ])

        expect(search(nil)).to eq([ ana, rui ])
        expect(search("follow")).to eq([ rui, ana ])
      end

      it "measures to the nearest of all services when only the name matches" do
        silva = nutritionist("Ana Silva", [ "Follow-up", lisboa ], [ "First appointment", braga ])
        other = nutritionist("Rui Silva", [ "Follow-up", porto ])

        expect(search("silva")).to eq([ silva, other ])
      end

      it "measures to the nearest of all services when both the name and a service match" do
        zara = nutritionist("Zara Sport", [ "Sports nutrition", lisboa ], [ "First appointment", porto ])
        rui = nutritionist("Rui", [ "Sports nutrition", lisboa ], [ "First appointment", braga ])
        miguel = nutritionist("Miguel", [ "Sports nutrition", braga ], [ "First appointment", lisboa ])

        # Miguel: matching service in Braga. Zara: name matched, nearest
        # service in Porto. Rui: matching service in Lisboa. (Measured to
        # her matching service, Zara would tie with Rui and sort after him.)
        expect(search("sport")).to eq([ miguel, zara, rui ])
      end
    end

    describe "from another origin" do
      def origin_at(name, lng, lat)
        Geo::Origin.new(query: name, name:, lat:, lng:, fallback: false)
      end

      it "sorts nearest to that origin first" do
        lisbon = create(:nutritionist, name: "Alice").tap { |n| create(:service, nutritionist: n, location: lisboa) }
        oporto = create(:nutritionist, name: "Bruno").tap { |n| create(:service, nutritionist: n, location: porto) }
        both = create(:nutritionist, name: "Zé").tap do |n|
          create(:service, nutritionist: n, name: "First appointment", location: lisboa)
          create(:service, nutritionist: n, name: "Follow-up", location: braga)
        end

        from_lisboa = described_class.new(origin: origin_at("Lisboa", -9.1393, 38.7223)).call

        expect(from_lisboa).to eq([ lisbon, both, oporto ])
      end

      it "loads each service with its distance to that origin, nearest first" do
        nutritionist = create(:nutritionist).tap do |n|
          create(:service, nutritionist: n, name: "In Lisboa", location: lisboa)
          create(:service, nutritionist: n, name: "In Porto", location: porto)
        end
        search = described_class.new(origin: origin_at("Porto", -8.6291, 41.1579))

        services = search.with_services(search.call).sole.services

        expect(services.map(&:name)).to eq([ "In Porto", "In Lisboa" ])
        expect(services.first.distance_meters).to be_within(1).of(0)
        expect(services.last.distance_meters).to be_within(3_000).of(274_000)
      end
    end
  end
end
