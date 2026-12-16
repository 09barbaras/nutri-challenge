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

  # Stands in for F3.3's Accept: lock the nutritionist, accept a request,
  # and commit only after the patient has had time to check for overlaps.
  it "waits for an accept in progress and then reports the time as taken" do
    other = create(:appointment_request, service:,
                                         starts_at: Time.zone.local(2026, 12, 16, 10, 0),
                                         ends_at: Time.zone.local(2026, 12, 16, 10, 45))
    locked = Concurrent::CountDownLatch.new(1)

    accept = Thread.new do
      ActiveRecord::Base.connection_pool.with_connection do
        ActiveRecord::Base.transaction do
          service.nutritionist.lock!
          locked.count_down
          sleep 0.3
          other.accepted!
        end
      end
    end
    locked.wait
    result = call_at_once([ "rui@example.com" ]).first
    accept.join

    expect(result.errors).to eq(starts_at: [ "This time is no longer available. Please pick another." ])
  end

  it "lets different patients submit at once" do
    results = call_at_once(%w[ana@example.com rui@example.com])

    expect(results).to all(be_a(AppointmentRequests::Create::Result).and(be_success))
    expect(AppointmentRequest.pending.count).to eq(2)
  end
end
