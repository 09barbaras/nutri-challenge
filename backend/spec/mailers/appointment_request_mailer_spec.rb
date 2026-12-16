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

  describe "#accepted" do
    subject(:mail) { described_class.with(appointment_request: request).accepted }

    it "goes to the patient from MAILER_FROM" do
      expect(mail.to).to eq([ "rita@example.com" ])
      expect(mail[:from].to_s).to eq("Nutri <no-reply@nutri.test>")
    end

    it "says the appointment is confirmed" do
      expect(mail.subject).to eq("Your appointment with Dr. Ana Costa is confirmed")
    end

    it "has the patient, service, date, times and location in both parts" do
      parts(mail).each do |body|
        expect(body).to include("Hi Rita Lopes,")
        expect(body).to include("confirmed")
        expect(body).to include("First consultation")
        expect(body).to include("Monday, 21st December 2026")
        expect(body).to include("9:30 am – 10:30 am")
        expect(body).to include("Clínica Nutri Braga")
        expect(body).to include("Avenida da Liberdade 120")
        expect(body).to include("Braga")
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
      expect(mail.subject).to eq("Your appointment request with Dr. Ana Costa was declined")
    end

    it "has the details and a link to request another time in both parts" do
      parts(mail).each do |body|
        expect(body).to include("Hi Rita Lopes,")
        expect(body).to include("declined")
        expect(body).to include("First consultation")
        expect(body).to include("Monday, 21st December 2026")
        expect(body).to include("9:30 am – 10:30 am")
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
end
