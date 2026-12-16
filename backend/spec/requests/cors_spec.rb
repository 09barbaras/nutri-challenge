require "rails_helper"

RSpec.describe "CORS", type: :request do
  it "allows the frontend origin to read API responses" do
    get "/api/v1/health", headers: { "Origin" => "http://localhost:5173" }

    expect(response.headers["Access-Control-Allow-Origin"]).to eq("http://localhost:5173")
  end

  it "does not allow other origins" do
    get "/api/v1/health", headers: { "Origin" => "http://evil.example" }

    expect(response.headers["Access-Control-Allow-Origin"]).to be_nil
  end

  # What the browser sends before the real request: the frontend's PATCH
  # carries X-Nutritionist-Id, and its POST sends JSON.
  {
    "PATCH" => [ "/api/v1/appointment_requests/1/accept", "x-nutritionist-id" ],
    "POST" => [ "/api/v1/appointment_requests", "content-type" ]
  }.each do |method, (path, header)|
    it "answers the preflight for a #{method} with #{header}" do
      options path, headers: {
        "Origin" => "http://localhost:5173",
        "Access-Control-Request-Method" => method,
        "Access-Control-Request-Headers" => header
      }

      expect(response).to have_http_status(:ok)
      expect(response.headers["Access-Control-Allow-Origin"]).to eq("http://localhost:5173")
      expect(response.headers["Access-Control-Allow-Methods"]).to include(method)
      expect(response.headers["Access-Control-Allow-Headers"]).to include(header)
    end
  end
end
