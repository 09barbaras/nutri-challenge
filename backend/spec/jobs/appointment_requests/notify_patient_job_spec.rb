require "rails_helper"

RSpec.describe AppointmentRequests::NotifyPatientJob do
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let(:patient) { create(:patient, email: "rita@example.com") }
  let(:request) { create(:appointment_request, patient:, status: :accepted, answered_at: now) }
  let(:deliveries) { ActionMailer::Base.deliveries }

  before { deliveries.clear }

  def perform(id = request.id)
    travel_to(now) { described_class.perform_now(id) }
  end

  it "sends the confirmed email for an accepted request and stamps notified_at" do
    perform

    expect(deliveries.size).to eq(1)
    expect(deliveries.last.to).to eq([ "rita@example.com" ])
    expect(deliveries.last.subject).to include("is confirmed")
    expect(request.reload.notified_at).to eq(now)
  end

  it "sends the declined email for a rejected request" do
    request.update!(status: :rejected)

    perform

    expect(deliveries.size).to eq(1)
    expect(deliveries.last.subject).to include("was declined")
  end

  it "sends nothing when the patient was already notified" do
    notified_at = now - 1.hour
    request.update!(notified_at:)

    perform

    expect(deliveries).to be_empty
    expect(request.reload.notified_at).to eq(notified_at)
  end

  it "sends one email when run twice" do
    perform
    perform

    expect(deliveries.size).to eq(1)
  end

  it "raises and leaves notified_at nil when the send fails, so a retry sends it" do
    allow_any_instance_of(Mail::Message).to receive(:deliver).and_raise(Errno::ECONNREFUSED)

    expect { perform }.to raise_error(Errno::ECONNREFUSED)
    expect(request.reload.notified_at).to be_nil
  end

  it "sends nothing for a pending or cancelled request" do
    %i[pending cancelled].each do |status|
      request.update!(status:, answered_at: nil)

      perform

      expect(deliveries).to be_empty
      expect(request.reload.notified_at).to be_nil
    end
  end

  it "does nothing when the request no longer exists" do
    expect { perform(0) }.not_to raise_error
    expect(deliveries).to be_empty
  end

  it "retries 5 times through Sidekiq" do
    expect(described_class.get_sidekiq_options["retry"]).to eq(5)
  end
end
