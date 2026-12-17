require "rails_helper"

RSpec.describe AppointmentRequestMailer do
  let(:nutritionist) { create(:nutritionist, name: "Ana Costa") }
  let(:location) do
    create(:location, name: "Clínica Nutri Braga", address: "Avenida da Liberdade 120", city: "Braga")
  end
  let(:service) do
    create(:service, nutritionist:, location:, name: "First consultation", duration_minutes: 60)
  end
  let(:patient) { create(:patient, name: "Rita Lopes", email: "rita@example.com") }
  # Monday 21 December 2026, 9:30 in Lisbon (UTC+0 in winter).
  let(:starts_at) { Time.zone.local(2026, 12, 21, 9, 30) }
  let(:request) { create(:appointment_request, patient:, service:, starts_at:) }

  def parts(mail)
    [ mail.html_part.decoded, mail.text_part.decoded ]
  end

  # The appointment details every email repeats, in both parts.
  def expect_details(mail)
    parts(mail).each do |body|
      expect(body).to include("Hi Rita Lopes,")
      expect(body).to include("First consultation")
      expect(body).to include("Monday, 21st December 2026")
      expect(body).to include("9:30 am – 10:30 am")
      expect(body).to include("Avenida da Liberdade 120, Braga")
    end
  end

  describe "#accepted" do
    subject(:mail) { described_class.with(appointment_request: request).accepted }

    it "goes to the patient from MAILER_FROM" do
      expect(mail.to).to eq([ "rita@example.com" ])
      expect(mail[:from].to_s).to eq("Nutri <no-reply@nutri.test>")
    end

    it "says the appointment is confirmed" do
      expect(mail.subject).to eq("Your appointment with Ana Costa is confirmed")
    end

    it "has the patient, service, date, times and location in both parts" do
      expect_details(mail)
      parts(mail).each do |body|
        expect(body).to include("Ana Costa confirmed your appointment.")
        expect(body).not_to include("Dr.")
        expect(body).to include("Clínica Nutri Braga")
      end
    end

    it "has no link to request another time" do
      parts(mail).each do |body|
        expect(body).not_to include("request another time")
      end
    end
  end

  describe "#rejected" do
    subject(:mail) { described_class.with(appointment_request: request).rejected }

    it "goes to the patient" do
      expect(mail.to).to eq([ "rita@example.com" ])
    end

    it "says the request was declined" do
      expect(mail.subject).to eq("Your appointment request with Ana Costa was declined")
    end

    it "has the details in both parts" do
      expect_details(mail)
      parts(mail).each do |body|
        expect(body).to include("Ana Costa declined your appointment request.")
        expect(body).not_to include("Dr.")
      end
    end

    it "links to the app to request another time" do
      expect(mail.text_part.decoded).to include("You can request another time at http://localhost:5173")
      expect(mail.html_part.decoded)
        .to include('You can request another time at <a style="color: #2f8f69;" href="http://localhost:5173">')
    end
  end

  it "shows times in Lisbon time in summer (UTC+1)" do
    request.update!(starts_at: Time.utc(2027, 7, 5, 8, 30), ends_at: Time.utc(2027, 7, 5, 9, 30))

    mail = described_class.with(appointment_request: request).accepted

    parts(mail).each do |body|
      expect(body).to include("Monday, 5th July 2027")
      expect(body).to include("9:30 am – 10:30 am")
    end
  end

  it "leaves the location name out when the location has none" do
    location.update!(name: nil)

    mail = described_class.with(appointment_request: request).accepted

    parts(mail).each do |body|
      expect(body).to include("Avenida da Liberdade 120")
      expect(body).not_to include("Clínica")
    end
  end

  context "when the request was made in Portuguese" do
    let(:request) { create(:appointment_request, patient:, service:, starts_at:, locale: "pt") }

    it "confirms in Portuguese" do
      mail = described_class.with(appointment_request: request).accepted

      expect(mail.subject).to eq("A sua consulta com Ana Costa está confirmada")
      parts(mail).each do |body|
        expect(body).to include("Olá Rita Lopes,")
        expect(body).to include("Ana Costa confirmou a sua consulta.")
        expect(body).to include("Até breve!")
      end
      expect(mail.html_part.decoded).to include('<html lang="pt">')
    end

    it "declines in Portuguese, with the link to request another time" do
      mail = described_class.with(appointment_request: request).rejected

      expect(mail.subject).to eq("O seu pedido de consulta com Ana Costa foi recusado")
      parts(mail).each do |body|
        expect(body).to include("Olá Rita Lopes,")
        expect(body).to include("Ana Costa recusou o seu pedido de consulta.")
      end
      expect(mail.text_part.decoded).to include("Pode pedir outro horário em http://localhost:5173")
      expect(mail.html_part.decoded)
        .to include('Pode pedir outro horário em <a style="color: #2f8f69;" href="http://localhost:5173">')
    end

    it "writes the date and times the Portuguese way" do
      mail = described_class.with(appointment_request: request).accepted

      parts(mail).each do |body|
        expect(body).to include("segunda-feira, 21 de dezembro de 2026")
        expect(body).to include("09:30 – 10:30")
      end
    end

    it "shows times in Lisbon time in summer (UTC+1)" do
      request.update!(starts_at: Time.utc(2027, 7, 5, 8, 30), ends_at: Time.utc(2027, 7, 5, 9, 30))

      mail = described_class.with(appointment_request: request).accepted

      parts(mail).each do |body|
        expect(body).to include("segunda-feira, 5 de julho de 2027")
        expect(body).to include("09:30 – 10:30")
      end
    end

    it "leaves the app's locale as it was" do
      described_class.with(appointment_request: request).accepted.deliver_now

      expect(I18n.locale).to eq(:en)
    end
  end
end
