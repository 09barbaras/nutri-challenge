require "rails_helper"

# Real commits are needed for threads to see each other's rows, so this
# file runs outside the per-example transaction and cleans up after itself.
RSpec.describe AppointmentRequests::Accept, "under concurrency" do
  self.use_transactional_tests = false

  # Tuesday 15 December 2026, 10:00 in Lisbon; the slot is the next morning.
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let(:slot) { now + 1.day }
  let(:service) { create(:service) }
  let(:nutritionist) { service.nutritionist }
  let!(:request) { request_at(slot) }

  after do
    ActiveRecord::Base.connection.truncate_tables(
      "appointment_requests", "patients", "services", "nutritionists", "locations"
    )
  end

  def request_at(starts_at)
    create(:appointment_request, service:, starts_at:, ends_at: starts_at + 1.hour)
  end

  def accept(target = request)
    described_class.call(nutritionist:, id: target.id, now:)
  end

  # Runs `first` until it has executed SQL matching `after`, then runs
  # `second` in that gap. `first` waits for `second` at most 1 s, so when
  # `second` blocks on a lock `first` holds, `first` goes on, commits and
  # lets `second` through. Fails if `first` never runs matching SQL.
  # Returns both results.
  def run_with_first_paused(after:, first:, second:)
    paused = Concurrent::CountDownLatch.new(1)
    second_done = Concurrent::CountDownLatch.new(1)
    pause = lambda do |*, payload|
      next unless Thread.current[:pause_after] && payload[:sql].match?(after)

      Thread.current[:pause_after] = false
      paused.count_down
      second_done.wait(1)
    end
    on_connection = ->(work) { ActiveRecord::Base.connection_pool.with_connection { work.call } }

    ActiveSupport::Notifications.subscribed(pause, "sql.active_record") do
      first_thread = Thread.new do
        Thread.current[:pause_after] = true
        on_connection.call(first)
      end
      second_thread = Thread.new do
        raise "first never ran SQL matching #{after.inspect}" unless paused.wait(2)

        on_connection.call(second).tap { second_done.count_down }
      end
      [ first_thread.value, second_thread.value ]
    end
  end

  NUTRITIONIST_LOCKED = /\ASELECT "nutritionists".* FOR UPDATE\z/
  REQUEST_ACCEPTED = /\AUPDATE "appointment_requests"/

  # Without the nutritionist lock, B would be accepted next to A and only
  # the exclusion constraint would stop it.
  it "lets one of two overlapping accepts win and the other conflict" do
    overlapping = request_at(slot + 30.minutes)

    first, second = run_with_first_paused(
      after: NUTRITIONIST_LOCKED, first: -> { accept }, second: -> { accept(overlapping) }
    )

    expect(first).to be_success
    expect(first.auto_rejected_ids).to eq([ overlapping.id ])
    expect(second.error).to eq(:conflict)
    expect(request.reload).to be_accepted
    expect(overlapping.reload).to be_rejected
  end

  # Create shares the nutritionist lock (FOR SHARE), so it waits for the
  # Accept and then sees the accepted request.
  it "makes a patient's request for the same time wait and then be refused" do
    first, second = run_with_first_paused(
      after: NUTRITIONIST_LOCKED,
      first: -> { accept },
      second: lambda {
        AppointmentRequests::Create.call(
          service_id: service.id, starts_at: slot.iso8601,
          patient: { name: "Ana Silva", email: "ana@example.com" }, now:
        )
      }
    )

    expect(first).to be_success
    expect(second.errors[:starts_at]).to eq([ "This time is no longer available. Please pick another." ])
    expect(AppointmentRequest.pending.overlapping(request.starts_at, request.ends_at)).to be_empty
  end

  # Reject locks the row, so it waits for the Accept's update and then
  # finds the request answered.
  it "makes a reject of the same request wait and then conflict" do
    first, second = run_with_first_paused(
      after: REQUEST_ACCEPTED,
      first: -> { accept },
      second: -> { AppointmentRequests::Reject.call(nutritionist:, id: request.id, now:) }
    )

    expect(first).to be_success
    expect(second.error).to eq(:conflict)
    expect(request.reload).to be_accepted
  end
end
