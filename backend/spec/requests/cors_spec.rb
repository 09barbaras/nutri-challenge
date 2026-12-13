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
end
