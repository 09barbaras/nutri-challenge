require "rails_helper"

# Real commits are needed for threads to see each other's rows, so this file
# runs outside the per-example transaction and cleans up after itself.
RSpec.describe AppointmentRequests::Create, "under concurrency" do
  self.use_transactional_tests = false

  # Tuesday 15 December 2026, 10:00 in Lisbon.
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let!(:service) { create(:service, duration_minutes: 45) }

  after do
    ActiveRecord::Base.connection.truncate_tables(
      "appointment_requests", "patients", "services", "nutritionists", "locations"
    )
  end

  # Starts every call at the same moment, each on its own connection, and
  # returns the results (or the errors raised) in order.
  def call_at_once(emails)
    start = Concurrent::CountDownLatch.new(1)
    threads = emails.map do |email|
      Thread.new do
        ActiveRecord::Base.connection_pool.with_connection do
          start.wait
          described_class.call(
            service_id: service.id, starts_at: "2026-12-16T10:30:00+00:00",
            patient: { name: "Ana Silva", email: }, now:
          )
        rescue StandardError => e
          e
        end
      end
    end
    start.count_down
    threads.map(&:value)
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
