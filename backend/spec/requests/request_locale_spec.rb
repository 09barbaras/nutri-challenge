require "rails_helper"

# The API answers in the language of the request's Accept-Language: the
# first one it speaks (en, pt), else English (F6).
RSpec.describe "Request locale", type: :request do
  def blank_name_error(headers = {})
    post "/api/v1/appointment_requests",
         params: { patient: { name: "", email: "ana@example.com" } },
         headers:,
         as: :json

    response.parsed_body.dig("errors", "patient.name")
  end

  it "answers in Portuguese for pt" do
    expect(blank_name_error("Accept-Language" => "pt")).to eq([ "não pode estar em branco" ])
  end

  it "takes the first language it speaks, with a region and weights" do
    expect(blank_name_error("Accept-Language" => "fr-FR, pt-PT;q=0.9, en;q=0.8"))
      .to eq([ "não pode estar em branco" ])
  end

  it "answers in English for a language it doesn't speak" do
    expect(blank_name_error("Accept-Language" => "fr")).to eq([ "can't be blank" ])
  end

  it "answers in English for a malformed header" do
    expect(blank_name_error("Accept-Language" => ", ;q=1,")).to eq([ "can't be blank" ])
  end

  it "answers in English without the header" do
    expect(blank_name_error).to eq([ "can't be blank" ])
  end

  it "leaves the locale as it was after the request" do
    blank_name_error("Accept-Language" => "pt")

    expect(I18n.locale).to eq(:en)
  end
end
