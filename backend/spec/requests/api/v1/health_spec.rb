require "swagger_helper"

RSpec.describe "Health", type: :request do
  path "/api/v1/health" do
    get "Checks that the API is up and can reach the database" do
      tags "Health"
      produces "application/json"

      response "200", "API and database are up" do
        schema type: :object,
               properties: { status: { type: :string, enum: [ "ok" ] } },
               required: [ "status" ]

        run_test! do
          expect(response.parsed_body).to eq("status" => "ok")
        end
      end

      response "503", "Database unreachable" do
        schema type: :object,
               properties: { status: { type: :string, enum: [ "error" ] } },
               required: [ "status" ]

        before do
          allow(ActiveRecord::Base.connection).to receive(:select_value)
            .and_raise(ActiveRecord::ConnectionNotEstablished)
        end

        run_test! do
          expect(response.parsed_body).to eq("status" => "error")
        end
      end
    end
  end
end
