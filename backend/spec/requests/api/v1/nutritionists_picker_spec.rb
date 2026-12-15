require "swagger_helper"

RSpec.describe "Nutritionist picker", type: :request do
  path "/api/v1/nutritionists/picker" do
    get "Lists every nutritionist to pick one to impersonate" do
      tags "Nutritionists"
      description "Only exists for the impersonation picker at /nutritionists: the app has no " \
                  "authentication (per the brief), so a visitor picks which nutritionist to act as. " \
                  "Sorted by name, not paginated."
      produces "application/json"

      response "200", "Nutritionists listed with their pending count" do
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
                       avatar_url: { type: :string, format: :uri, nullable: true },
                       pending_count: {
                         type: :integer,
                         description: "Pending requests that start in the future"
                       }
                     },
                     required: %w[id name title avatar_url pending_count]
                   }
                 }
               },
               required: [ "nutritionists" ]

        let(:busy) { create(:nutritionist, name: "Rui Almeida") }

        before do
          create(:nutritionist, name: "Ana Rodrigues", avatar_url: "/avatars/avatar-02.svg")

          service = create(:service, nutritionist: busy)
          create(:appointment_request, service:, starts_at: 1.week.from_now.change(hour: 10))
          create(:appointment_request, service:, starts_at: 2.weeks.from_now.change(hour: 10))
          create(:appointment_request, service:, status: :accepted)
          create(:appointment_request, service:, status: :rejected)
          create(:appointment_request, service:, status: :cancelled)
          create(:appointment_request, service:).update_columns(starts_at: 1.hour.ago, ends_at: 30.minutes.ago)

          other = create(:nutritionist, name: "Carla Mendes")
          create(:appointment_request, service: create(:service, nutritionist: other))
        end

        run_test! do
          nutritionists = response.parsed_body["nutritionists"]
          by_name = nutritionists.index_by { |nutritionist| nutritionist["name"] }

          expect(nutritionists.pluck("name")).to eq([ "Ana Rodrigues", "Carla Mendes", "Rui Almeida" ])
          expect(by_name["Carla Mendes"]["pending_count"]).to eq(1)
          expect(by_name["Ana Rodrigues"]).to include(
            "pending_count" => 0, "avatar_url" => "http://www.example.com/avatars/avatar-02.svg"
          )
          expect(by_name["Rui Almeida"]).to include("pending_count" => 2, "avatar_url" => nil)
        end
      end
    end
  end
end
