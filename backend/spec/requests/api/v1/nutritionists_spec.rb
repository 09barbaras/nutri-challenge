require "swagger_helper"

RSpec.describe "Nutritionists", type: :request do
  path "/api/v1/nutritionists" do
    get "Lists nutritionists sorted by name" do
      tags "Nutritionists"
      produces "application/json"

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
                       avatar_url: { type: :string, format: :uri, nullable: true }
                     },
                     required: %w[id name title license_number avatar_url]
                   }
                 }
               },
               required: [ "nutritionists" ]

        before do
          create(:nutritionist, name: "Rui Almeida", avatar_url: nil)
          create(:nutritionist, name: "Ana Rodrigues", avatar_url: "/avatars/avatar-02.svg")
        end

        run_test! do
          nutritionists = response.parsed_body["nutritionists"]

          expect(nutritionists.pluck("name")).to eq([ "Ana Rodrigues", "Rui Almeida" ])
          expect(nutritionists.first["avatar_url"]).to eq("http://www.example.com/avatars/avatar-02.svg")
          expect(nutritionists.last["avatar_url"]).to be_nil
        end
      end

      response "200", "No nutritionists yet" do
        run_test! do
          expect(response.parsed_body).to eq("nutritionists" => [])
        end
      end
    end
  end
end
