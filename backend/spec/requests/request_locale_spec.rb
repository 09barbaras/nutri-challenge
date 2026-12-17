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

  describe "the API's own messages in Portuguese" do
    let(:pt) { { "Accept-Language" => "pt" } }
    let(:nutritionist) { create(:nutritionist) }
    let(:starts_at) { 1.week.from_now.change(hour: 10) }
    let(:appointment_request) do
      create(:appointment_request, service: create(:service, nutritionist:), starts_at:)
    end

    def answer(action)
      patch "/api/v1/appointment_requests/#{appointment_request.id}/#{action}",
            headers: pt.merge("X-Nutritionist-Id" => nutritionist.id.to_s)
      response.parsed_body["error"]
    end

    it "says a request doesn't exist" do
      patch "/api/v1/appointment_requests/0/reject", headers: pt.merge("X-Nutritionist-Id" => nutritionist.id.to_s)

      expect(response.parsed_body["error"]).to eq("Não encontrado")
    end

    it "says a request was already answered" do
      appointment_request.update!(status: :accepted, answered_at: 1.hour.ago)

      expect(answer(:reject)).to eq("Este pedido já foi respondido.")
    end

    it "says a request has expired" do
      appointment_request.update_columns(starts_at: 1.hour.ago, ends_at: 15.minutes.from_now)

      expect(answer(:reject)).to eq("Este pedido expirou.")
    end

    it "says a time was just taken" do
      create(:appointment_request, service: appointment_request.service, starts_at: starts_at + 15.minutes,
                                   status: :accepted, answered_at: 1.day.ago)

      expect(answer(:accept)).to eq("Este horário acabou de ser ocupado.")
    end

    it "names the patient's own position" do
      get "/api/v1/nutritionists", params: { lat: 41.1579, lng: -8.6291 }, headers: pt

      expect(response.parsed_body.dig("meta", "origin", "name")).to eq("Localização atual")
    end

    it "says another request for the email was sent at the same time" do
      allow(AppointmentRequests::Create).to receive(:call) do
        create_list(:appointment_request, 2, patient: create(:patient))
      end

      post "/api/v1/appointment_requests", params: {}, headers: pt, as: :json

      expect(response.parsed_body["error"])
        .to eq("Foi enviado outro pedido com este email ao mesmo tempo. Tente novamente.")
    end
  end
end
