require "rails_helper"

RSpec.describe AppointmentRequests::Reject do
  # Tuesday 15 December 2026, 10:00 in Lisbon.
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let(:service) { create(:service) }
  let(:nutritionist) { service.nutritionist }
  let!(:request) { create(:appointment_request, service:, starts_at: now + 1.day) }

  def call(id: request.id, as: nutritionist)
    described_class.call(nutritionist: as, id:, now:)
  end

  it "rejects a pending request and stamps answered_at" do
    result = call

    expect(result).to be_success
    expect(result.appointment_request).to eq(request)
    expect(result.auto_rejected_ids).to eq([])
    expect(request.reload).to be_rejected
    expect(request.answered_at).to eq(now)
  end

  it "is not found for another nutritionist's request, and leaves it pending" do
    other = create(:service).nutritionist

    result = call(as: other)

    expect(result).not_to be_success
    expect(result.error).to eq(:not_found)
    expect(request.reload).to be_pending
  end

  it "is not found for an unknown request" do
    expect(call(id: 0).error).to eq(:not_found)
  end

  it "is a conflict for an already answered request" do
    request.update!(status: :accepted, answered_at: now - 1.hour)

    result = call

    expect(result.error).to eq(:conflict)
    expect(request.reload).to be_accepted
    expect(request.answered_at).to eq(now - 1.hour)
  end

  it "is expired for a pending request that has already started" do
    request.update!(starts_at: now - 1.hour, ends_at: now)

    result = call

    expect(result.error).to eq(:expired)
    expect(request.reload).to be_pending
  end

  it "leaves a cancelled request untouched" do
    request.cancelled!

    result = call

    expect(result.error).to eq(:conflict)
    expect(request.reload).to be_cancelled
    expect(request.answered_at).to be_nil
  end

  it "only touches the request it was given" do
    sibling = create(:appointment_request, service:, starts_at: now + 2.days)

    call

    expect(sibling.reload).to be_pending
  end

  describe "emailing the patient" do
    it "enqueues one job for the rejected request" do
      expect { call }.to have_enqueued_job(AppointmentRequests::NotifyPatientJob).with(request.id).exactly(:once)
    end

    it "still rejects and logs the request when its email can't be queued" do
      allow(AppointmentRequests::NotifyPatientJob).to receive(:perform_later)
        .and_raise(RedisClient::CannotConnectError, "Redis is down")
      allow(Rails.logger).to receive(:error)

      expect(call).to be_success
      expect(request.reload).to be_rejected
      expect(Rails.logger).to have_received(:error).with(/request #{request.id}.*Redis is down/)
    end

    it "enqueues none for another nutritionist's request" do
      expect { call(as: create(:service).nutritionist) }.not_to have_enqueued_job
    end

    it "enqueues none for an unknown request" do
      expect { call(id: 0) }.not_to have_enqueued_job
    end

    it "enqueues none for an expired request" do
      request.update!(starts_at: now - 1.hour, ends_at: now)

      expect { call }.not_to have_enqueued_job
    end

    it "enqueues none for a cancelled request" do
      request.cancelled!

      expect { call }.not_to have_enqueued_job
    end

    it "enqueues none for an already answered request" do
      request.update!(status: :accepted, answered_at: now - 1.hour)

      expect { call }.not_to have_enqueued_job
    end
  end
end

# Real commits are needed for threads to see each other's rows, so this
# group runs outside the per-example transaction and cleans up after itself.
RSpec.describe AppointmentRequests::Reject, "under concurrency" do
  self.use_transactional_tests = false

  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let!(:request) { create(:appointment_request, starts_at: now + 1.day) }

  after do
    ActiveRecord::Base.connection.truncate_tables(
      "appointment_requests", "patients", "services", "nutritionists", "locations"
    )
  end

  def reject
    ActiveRecord::Base.connection_pool.with_connection do
      described_class.call(nutritionist: request.nutritionist, id: request.id, now:)
    end
  end

  # Reject A pauses right after reading the ids it will reject; reject B runs
  # in that gap. The row lock makes B wait for A (A stops waiting for B after
  # 1 s), so B then finds the request answered. Without the lock both would
  # update the row and both would succeed.
  it "makes a second reject wait for the first one and then conflict" do
    ids_read = Concurrent::CountDownLatch.new(1)
    second_done = Concurrent::CountDownLatch.new(1)
    pause_after_ids = lambda do |*, payload|
      next unless Thread.current[:pause_after_ids] && payload[:sql].start_with?('SELECT "appointment_requests"."id"')

      ids_read.count_down
      second_done.wait(1)
    end

    first, second = ActiveSupport::Notifications.subscribed(pause_after_ids, "sql.active_record") do
      first = Thread.new do
        Thread.current[:pause_after_ids] = true
        reject
      end
      second = Thread.new do
        ids_read.wait
        reject.tap { second_done.count_down }
      end
      [ first.value, second.value ]
    end

    expect(first).to be_success
    expect(second.error).to eq(:conflict)
    expect(request.reload).to be_rejected
  end
end
