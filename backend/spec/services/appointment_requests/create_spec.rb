require "rails_helper"

RSpec.describe AppointmentRequests::Create do
  # Tuesday 15 December 2026, 10:00 in Lisbon.
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let(:service) { create(:service, duration_minutes: 45) }
  let(:starts_at) { "2026-12-16T10:30:00+00:00" }
  let(:params) do
    { service_id: service.id, starts_at:, patient: { name: "Ana Silva", email: "Ana@Example.com " } }
  end

  def call(overrides = {})
    described_class.call(**params, **overrides, now:)
  end

  def call_as(patient)
    call(patient: { name: "Ana Silva", email: "ana@example.com" }.merge(patient))
  end

  context "with valid input" do
    it "creates a pending request for the service's nutritionist" do
      result = call

      expect(result).to be_success
      request = result.appointment_request
      expect(request).to be_persisted.and be_pending
      expect(request.service).to eq(service)
      expect(request.nutritionist).to eq(service.nutritionist)
    end

    it "sets the time range from the service's duration" do
      request = call.appointment_request

      expect(request.starts_at).to eq(Time.zone.local(2026, 12, 16, 10, 30))
      expect(request.ends_at).to eq(Time.zone.local(2026, 12, 16, 11, 15))
    end

    it "creates the patient with a normalised email" do
      result = nil
      expect { result = call }.to change(Patient, :count).by(1)

      expect(result.appointment_request.patient.email).to eq("ana@example.com")
    end

    it "stores the language of the current request" do
      request = I18n.with_locale(:pt) { call.appointment_request }

      expect(request.reload.locale).to eq("pt")
    end

    it "stores English by default" do
      expect(call.appointment_request.reload.locale).to eq("en")
    end

    it "stores a language it is given" do
      expect(call(locale: :pt).appointment_request.reload.locale).to eq("pt")
    end

    it "reuses a returning patient and updates their name" do
      patient = create(:patient, name: "Ana S.", email: "ana@example.com")

      expect { call_as(email: "ANA@example.com") }.not_to change(Patient, :count)
      expect(patient.reload.name).to eq("Ana Silva")
    end
  end

  context "when the patient already has a pending request" do
    let(:patient) { create(:patient, email: "ana@example.com") }
    let!(:old_request) { create(:appointment_request, patient:) }

    it "cancels it and returns it as replaced" do
      result = call

      expect(result).to be_success
      expect(old_request.reload).to be_cancelled
      expect(result.replaced).to eq(old_request)
      expect(result.appointment_request).to be_pending
    end

    it "does it for the same nutritionist too" do
      result = call(service_id: create(:service, name: "First consultation", nutritionist: old_request.nutritionist).id)

      expect(old_request.reload).to be_cancelled
      expect(result.replaced).to eq(old_request)
    end

    it "cancels one whose time has passed without returning it as replaced" do
      old_request.update!(starts_at: now - 1.day, ends_at: now - 1.day + 45.minutes)

      result = call

      expect(old_request.reload).to be_cancelled
      expect(result.replaced).to be_nil
    end

    it "doesn't return one that starts right now as replaced" do
      old_request.update!(starts_at: now, ends_at: now + 45.minutes)

      expect(call.replaced).to be_nil
    end

    it "sends no email for the cancelled request" do
      call

      expect(old_request.reload.notified_at).to be_nil
    end

    it "cancels nothing when the new request is invalid" do
      result = call(starts_at: "")

      expect(result.replaced).to be_nil
      expect(old_request.reload).to be_pending
    end

    it "leaves another patient's pending request alone" do
      other = create(:appointment_request)

      call

      expect(other.reload).to be_pending
    end
  end

  context "when the patient has no pending request" do
    it "replaces nothing" do
      expect(call.replaced).to be_nil
    end

    it "leaves an earlier accepted request alone" do
      accepted = create(:appointment_request, patient: create(:patient, email: "ana@example.com"), status: :accepted)

      result = call

      expect(result.replaced).to be_nil
      expect(accepted.reload).to be_accepted
    end
  end

  context "when the time overlaps an accepted request" do
    # The new request runs 10:30–11:15 on Wednesday 16 December.
    def accepted(from, to, nutritionist: service.nutritionist, status: :accepted)
      create(:appointment_request, status:,
                                   service: create(:service, name: "Other #{from}", nutritionist:),
                                   starts_at: Time.zone.local(2026, 12, 16, *from),
                                   ends_at: Time.zone.local(2026, 12, 16, *to))
    end

    let(:taken) { { starts_at: [ "This time is no longer available. Please pick another." ] } }

    it "reports the time as taken" do
      accepted([ 10, 0 ], [ 11, 0 ])

      expect(call.errors).to eq(taken)
    end

    it "reports a range that only starts inside the new one as taken" do
      accepted([ 11, 0 ], [ 11, 30 ])

      expect(call.errors).to eq(taken)
    end

    it "saves nothing and keeps the patient's pending request" do
      patient = create(:patient, name: "Ana S.", email: "ana@example.com")
      pending = create(:appointment_request, patient:)
      accepted([ 10, 0 ], [ 11, 0 ])

      expect { call }.not_to change(AppointmentRequest, :count)
      expect(pending.reload).to be_pending
      expect(patient.reload.name).to eq("Ana S.")
    end

    it "allows back-to-back requests" do
      accepted([ 9, 45 ], [ 10, 30 ])
      accepted([ 11, 15 ], [ 12, 0 ])

      expect(call).to be_success
    end

    it "ignores another nutritionist's accepted request" do
      accepted([ 10, 0 ], [ 11, 0 ], nutritionist: create(:nutritionist))

      expect(call).to be_success
    end

    it "ignores requests that aren't accepted" do
      accepted([ 10, 0 ], [ 11, 0 ], status: :pending)
      accepted([ 10, 30 ], [ 11, 0 ], status: :rejected)
      accepted([ 10, 45 ], [ 11, 15 ], status: :cancelled)

      expect(call).to be_success
    end
  end

  context "with invalid input" do
    it "reports a blank name and an invalid email under patient.*" do
      result = call_as(name: "", email: "nope")

      expect(result).not_to be_success
      expect(result.errors).to include("patient.name": [ "can't be blank" ], "patient.email": [ "is invalid" ])
    end

    it "reports a name over 100 characters" do
      expect(call_as(name: "a" * 101).errors[:"patient.name"]).to eq([ "is too long (maximum is 100 characters)" ])
    end

    it "reports an unknown service" do
      expect(call(service_id: 0).errors).to eq(service_id: [ "does not exist" ])
    end

    it "reports a missing start" do
      expect(call(starts_at: "").errors).to eq(starts_at: [ "can't be blank" ])
    end

    it "reports a start that isn't an ISO-8601 time" do
      expect(call(starts_at: "tomorrow at ten").errors).to eq(starts_at: [ "is invalid" ])
    end

    # Ruby rolls them over: 29 Feb 2027 would book Monday 1 March.
    [ "2027-02-29T10:00:00+00:00", "2027-04-31T10:00:00+01:00", "20270229T100000Z" ].each do |starts_at|
      it "reports #{starts_at}, a date that doesn't exist, as invalid" do
        expect(call(starts_at:).errors).to eq(starts_at: [ "is invalid" ])
      end
    end

    # JSON can send any type: none of these may raise (a 500).
    [ 1_765_879_200, true, [ "2026-12-16T10:30:00+00:00" ], { "at" => "10:30" } ].each do |starts_at|
      it "reports a start sent as #{starts_at.class} as invalid" do
        expect(call(starts_at:).errors).to eq(starts_at: [ "is invalid" ])
      end
    end

    it "reports a start that breaks the slot rules" do
      expect(call(starts_at: "2026-12-19T10:00:00+00:00").errors).to eq(starts_at: [ "must be on a weekday" ])
    end

    it "checks the end against the service's duration" do
      result = call(starts_at: "2026-12-16T18:30:00+00:00") # 18:30 + 45 min ends 19:15

      expect(result.errors).to eq(starts_at: [ "must end by 19:00" ])
    end

    it "reports every field error at once" do
      result = call(starts_at: "", patient: { name: "", email: "ana@example.com" })

      expect(result.errors.keys).to contain_exactly(:"patient.name", :starts_at)
    end

    it "reports a missing patient" do
      expect(call(patient: nil).errors.keys).to contain_exactly(:"patient.name", :"patient.email")
    end

    context "in Portuguese" do
      around { |example| I18n.with_locale(:pt) { example.run } }

      it "reports an unknown service" do
        expect(call(service_id: 0).errors).to eq(service_id: [ "não existe" ])
      end

      it "reports a missing start" do
        expect(call(starts_at: "").errors).to eq(starts_at: [ "não pode estar em branco" ])
      end

      it "reports a start that isn't an ISO-8601 time" do
        expect(call(starts_at: "tomorrow at ten").errors).to eq(starts_at: [ "é inválido" ])
      end

      it "reports a time that overlaps an accepted request" do
        create(:appointment_request, service: create(:service, name: "Other", nutritionist: service.nutritionist),
                                     status: :accepted, answered_at: 1.day.ago,
                                     starts_at: Time.zone.local(2026, 12, 16, 10, 0),
                                     ends_at: Time.zone.local(2026, 12, 16, 11, 0))

        expect(call.errors).to eq(starts_at: [ "Este horário já não está disponível. Escolha outro." ])
      end
    end

    it "saves nothing, not even a returning patient's new name" do
      patient = create(:patient, name: "Ana S.", email: "ana@example.com")

      expect { call(starts_at: "") }.not_to change(AppointmentRequest, :count)
      expect(patient.reload.name).to eq("Ana S.")
    end
  end
end
