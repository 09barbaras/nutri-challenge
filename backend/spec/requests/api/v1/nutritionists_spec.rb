require "swagger_helper"

RSpec.describe "Nutritionists", type: :request do
  path "/api/v1/nutritionists" do
    get "Lists nutritionists nearest to Braga first, 5 per page" do
      tags "Nutritionists"
      produces "application/json"
      parameter name: :q, in: :query, type: :string, required: false,
                description: "Matches the nutritionist's name or any service name " \
                             "(substring, ignoring case and accents). Blank or missing lists everyone."
      parameter name: :page, in: :query, type: :integer, required: false,
                description: "Page number, from 1. Missing or invalid means 1; past the last page returns an empty list."

      response "200", "Nutritionists listed" do
        schema type: :object,
               properties: {
                 nutritionists: {
                   type: :array,
                   items: {
                     type: :object,
                     properties: {
                       id: { type: :integer },
                       name: { type: :string },
                       title: { type: :string },
                       license_number: { type: :string },
                       avatar_url: { type: :string, format: :uri, nullable: true },
                       services: {
                         type: :array,
                         description: "Nearest to Braga first. When the nutritionist was found only " \
                                      "through a service name, the matching services come first.",
                         items: {
                           type: :object,
                           properties: {
                             id: { type: :integer },
                             name: { type: :string },
                             price_cents: { type: :integer },
                             currency: { type: :string },
                             duration_minutes: { type: :integer },
                             location: {
                               type: :object,
                               properties: {
                                 name: { type: :string, nullable: true },
                                 address: { type: :string },
                                 city: { type: :string }
                               },
                               required: %w[name address city]
                             }
                           },
                           required: %w[id name price_cents currency duration_minutes location]
                         }
                       }
                     },
                     required: %w[id name title license_number avatar_url services]
                   }
                 },
                 meta: {
                   type: :object,
                   properties: {
                     page: { type: :integer },
                     pages: { type: :integer },
                     count: { type: :integer },
                     series: {
                       type: :array,
                       description: 'Up to 7 slots: page numbers, "gap", and the current page as {"current": n}.',
                       items: {
                         oneOf: [
                           { type: :integer },
                           { type: :string, enum: [ "gap" ] },
                           {
                             type: :object,
                             properties: { current: { type: :integer } },
                             required: [ "current" ]
                           }
                         ]
                       }
                     }
                   },
                   required: %w[page pages count series]
                 }
               },
               required: %w[nutritionists meta]

        before do
          create(:nutritionist, name: "Rui Almeida", avatar_url: nil)
          ana = create(:nutritionist, name: "Ana Rodrigues", avatar_url: "/avatars/avatar-02.svg")
          create(:service, nutritionist: ana, name: "Follow-up",
                           location: create(:location, address: "Avenida da Liberdade 120", city: "Braga"))
        end

        run_test! do
          nutritionists = response.parsed_body["nutritionists"]

          expect(nutritionists.pluck("name")).to eq([ "Ana Rodrigues", "Rui Almeida" ])
          expect(nutritionists.first["avatar_url"]).to eq("http://www.example.com/avatars/avatar-02.svg")
          expect(nutritionists.last["avatar_url"]).to be_nil
          expect(nutritionists.first["services"].sole).to include(
            "name" => "Follow-up",
            "location" => include("address" => "Avenida da Liberdade 120", "city" => "Braga")
          )
          expect(nutritionists.last["services"]).to eq([])
        end
      end

      response "200", "Filtered by name or service" do
        let(:q) { "joao" }

        before do
          create(:nutritionist, name: "João Silva")
          ana = create(:nutritionist, name: "Ana Costa")
          create(:service, nutritionist: ana, name: "Follow-up")
          create(:service, nutritionist: ana, name: "Joao's method")
          create(:nutritionist, name: "Rui Lopes")
        end

        run_test! do
          nutritionists = response.parsed_body["nutritionists"]

          expect(nutritionists.pluck("name")).to eq([ "Ana Costa", "João Silva" ])
          # Ana is found only through "Joao's method", so it comes first.
          expect(nutritionists.first["services"].pluck("name")).to eq([ "Joao's method", "Follow-up" ])
        end
      end

      response "200", "Second page" do
        let(:page) { 2 }

        before do
          %w[Ana Bruno Carla Diogo Eva Filipa Gil].each { |name| create(:nutritionist, name:) }
        end

        run_test! do
          body = response.parsed_body

          expect(body["nutritionists"].pluck("name")).to eq(%w[Filipa Gil])
          expect(body["meta"]).to eq("page" => 2, "pages" => 2, "count" => 7, "series" => [ 1, { "current" => 2 } ])
        end
      end

      response "200", "Filtered and paginated" do
        let(:q) { "follow" }

        before do
          6.times do |i|
            create(:service, nutritionist: create(:nutritionist, name: "Follower #{i}"), name: "Diet plan")
          end
          create(:nutritionist, name: "Rui Lopes")
        end

        run_test! do
          body = response.parsed_body

          expect(body["nutritionists"].size).to eq(5)
          expect(body["meta"]).to include("page" => 1, "pages" => 2, "count" => 6)
        end
      end

      response "200", "Page past the last one" do
        let(:page) { 9 }

        before { create(:nutritionist) }

        run_test! do
          body = response.parsed_body

          expect(body["nutritionists"]).to eq([])
          expect(body["meta"]).to include("page" => 9, "pages" => 1, "count" => 1)
        end
      end

      response "200", "No nutritionists yet" do
        run_test! do
          expect(response.parsed_body).to eq(
            "nutritionists" => [],
            "meta" => { "page" => 1, "pages" => 1, "count" => 0, "series" => [ { "current" => 1 } ] }
          )
        end
      end
    end
  end

  describe "service order on each card" do
    def location_at(city, lng, lat)
      create(:location, city:, coords: RGeo::Geographic.spherical_factory(srid: 4326).point(lng, lat))
    end

    let(:braga) { location_at("Braga", -8.4220, 41.5470) }
    let(:porto) { location_at("Porto", -8.6291, 41.1579) }
    let(:lisboa) { location_at("Lisboa", -9.1393, 38.7223) }

    def services_of(name, q: nil)
      get "/api/v1/nutritionists", params: { q: }
      response.parsed_body["nutritionists"].find { |n| n["name"] == name }["services"]
                                           .map { |s| "#{s["name"]}@#{s["location"]["city"]}" }
    end

    before do
      nutritionist = create(:nutritionist, name: "Ana Sport")
      create(:service, nutritionist:, name: "First appointment", location: porto)
      create(:service, nutritionist:, name: "Sports nutrition", location: lisboa)
      create(:service, nutritionist:, name: "Weight management", location: braga)
    end

    it "lists services nearest to Braga first when there is no term" do
      expect(services_of("Ana Sport")).to eq(
        [ "Weight management@Braga", "First appointment@Porto", "Sports nutrition@Lisboa" ]
      )
    end

    it "lists the matching services first when found only through a service name" do
      expect(services_of("Ana Sport", q: "nutrition")).to eq(
        [ "Sports nutrition@Lisboa", "Weight management@Braga", "First appointment@Porto" ]
      )
    end

    it "lists services nearest first when the name matched, even if a service matched too" do
      expect(services_of("Ana Sport", q: "sport")).to eq(
        [ "Weight management@Braga", "First appointment@Porto", "Sports nutrition@Lisboa" ]
      )
    end
  end

  describe "queries" do
    def query_count
      count = 0
      counter = ->(*, payload) { count += 1 unless payload[:name] == "SCHEMA" }
      ActiveSupport::Notifications.subscribed(counter, "sql.active_record") do
        get "/api/v1/nutritionists"
      end
      count
    end

    def create_nutritionist_with_services
      nutritionist = create(:nutritionist)
      create(:service, nutritionist: nutritionist, name: "First appointment")
      create(:service, nutritionist: nutritionist, name: "Follow-up")
    end

    it "does not grow with the number of nutritionists (no N+1)" do
      create_nutritionist_with_services
      baseline = query_count

      2.times { create_nutritionist_with_services }

      expect(query_count).to eq(baseline)
    end
  end
end
