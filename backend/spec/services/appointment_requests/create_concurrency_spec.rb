require "rails_helper"

# Threads see each other's rows through real commits (see Concurrency).
RSpec.describe AppointmentRequests::Create, "under concurrency", :concurrency do
  # Tuesday 15 December 2026, 10:00 in Lisbon.
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let!(:service) { create(:service, duration_minutes: 45) }

  # Starts every call at the same moment, each on its own connection, and
  # returns the results (or the errors raised) in order.
  def call_at_once(emails)
    start = Concurrent::CountDownLatch.new(1)
    threads = emails.map do |email|
      Thread.new do
        on_own_connection(lambda {
          start.wait
          create_request(email)
        })
      rescue StandardError => e
        e
      end
    end
    start.count_down
    threads.map(&:value)
  end

  def create_request(email)
    described_class.call(
      service_id: service.id, starts_at: "2026-12-16T10:30:00+00:00",
      patient: { name: "Ana Silva", email: }, now:
    )
  end

  PATIENT_LOOKED_UP = /\ASELECT "patients"\.\* FROM "patients" WHERE "patients"\."email"/

  # A was the first to look the patient up and found none; B saves them
  # before A goes on. A must then wait for B and reuse the patient, not
  # report the email as taken.
  it "reuses a patient saved by a submit that finished in between" do
    first, second = run_with_first_paused(
      after: PATIENT_LOOKED_UP,
      first: -> { create_request("ana@example.com") },
      second: -> { create_request("ana@example.com") }
    )

    expect(second).to be_success
    expect(first.errors).to eq({})
    expect(Patient.count).to eq(1)
    expect(AppointmentRequest.pending.count).to eq(1)
  end

  it "leaves one pending request when the same patient submits several at once" do
    results = call_at_once(%w[ana@example.com ANA@example.com ana@example.com Ana@Example.com ana@example.com])

    expect(results).to all(be_a(AppointmentRequests::Create::Result).and(be_success))
    expect(Patient.count).to eq(1)
    expect(AppointmentRequest.pending.count).to eq(1)
    expect(AppointmentRequest.cancelled.count).to eq(4)
  end

  it "lets different patients submit at once" do
    results = call_at_once(%w[ana@example.com rui@example.com])

    expect(results).to all(be_a(AppointmentRequests::Create::Result).and(be_success))
    expect(AppointmentRequest.pending.count).to eq(2)
  end
end
