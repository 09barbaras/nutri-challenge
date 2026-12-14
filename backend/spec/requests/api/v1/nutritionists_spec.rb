require "swagger_helper"

RSpec.describe "Nutritionists", type: :request do
  path "/api/v1/nutritionists" do
    get "Lists nutritionists sorted by name" do
      tags "Nutritionists"
      produces "application/json"
      parameter name: :q, in: :query, type: :string, required: false,
                description: "Matches the nutritionist's name or any service name " \
                             "(substring, ignoring case and accents). Blank or missing lists everyone."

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
                 }
               },
               required: [ "nutritionists" ]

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
          expect(nutritionists.first["services"].pluck("name")).to eq([ "Follow-up", "Joao's method" ])
        end
      end

      response "200", "No nutritionists yet" do
        run_test! do
          expect(response.parsed_body).to eq("nutritionists" => [])
        end
      end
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
