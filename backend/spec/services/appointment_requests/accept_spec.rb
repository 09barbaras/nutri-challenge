require "rails_helper"

RSpec.describe AppointmentRequests::Accept do
  # Tuesday 15 December 2026, 10:00 in Lisbon.
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let(:slot) { now + 1.day }
  let(:service) { create(:service) }
  let(:nutritionist) { service.nutritionist }
  let!(:request) { request_at(slot) }

  # A one-hour request of the nutritionist, `offset` from `starts_at`.
  def request_at(starts_at, offset = 0.minutes, service: self.service, **attributes)
    starts_at += offset
    create(:appointment_request, service:, starts_at:, ends_at: starts_at + 1.hour, **attributes)
  end

  def call(id: request.id, as: nutritionist)
    described_class.call(nutritionist: as, id:, now:)
  end

  it "accepts a pending request and stamps answered_at" do
    result = call

    expect(result).to be_success
    expect(result.appointment_request).to eq(request)
    expect(result.auto_rejected_ids).to eq([])
    expect(request.reload).to be_accepted
    expect(request.answered_at).to eq(now)
  end

  it "rejects the overlapping pending requests and returns their ids" do
    earlier = request_at(slot, -30.minutes)
    later = request_at(slot, 30.minutes)

    result = call

    expect(result.auto_rejected_ids).to contain_exactly(earlier.id, later.id)
    [ earlier, later ].each do |overlapping|
      expect(overlapping.reload).to be_rejected
      expect(overlapping.answered_at).to eq(now)
    end
  end

  it "leaves back-to-back, other nutritionists', cancelled and past requests untouched" do
    before = request_at(slot, -1.hour)
    after = request_at(slot, 1.hour)
    other_nutritionists = request_at(slot, service: create(:service))
    cancelled = request_at(slot, status: :cancelled)

    result = call

    expect(result.auto_rejected_ids).to eq([])
    expect([ before, after, other_nutritionists ].map { it.reload.status }).to all(eq("pending"))
    expect(cancelled.reload).to be_cancelled
    expect(cancelled.answered_at).to be_nil
  end

  it "is not found for another nutritionist's request, and leaves it pending" do
    result = call(as: create(:service).nutritionist)

    expect(result).not_to be_success
    expect(result.error).to eq(:not_found)
    expect(request.reload).to be_pending
  end

  it "is not found for an unknown request" do
    expect(call(id: 0).error).to eq(:not_found)
  end

  it "is a conflict for an already answered request" do
    request.update!(status: :rejected, answered_at: now - 1.hour)

    result = call

    expect(result.error).to eq(:conflict)
    expect(request.reload).to be_rejected
    expect(request.answered_at).to eq(now - 1.hour)
  end

  it "is a conflict for a cancelled request, and leaves it untouched" do
    request.cancelled!

    expect(call.error).to eq(:conflict)
    expect(request.reload).to be_cancelled
    expect(request.answered_at).to be_nil
  end

  it "is expired for a pending request that has already started, and rejects nothing" do
    request.update!(starts_at: now - 1.hour, ends_at: now)
    overlapping = request_at(now, -30.minutes)

    result = call

    expect(result.error).to eq(:expired)
    expect(request.reload).to be_pending
    expect(overlapping.reload).to be_pending
  end

  it "is taken when the time overlaps an accepted request, and changes nothing" do
    request_at(slot, 30.minutes, status: :accepted, answered_at: now - 1.day)
    overlapping = request_at(slot, -30.minutes)

    result = call

    expect(result.error).to eq(:taken)
    expect(request.reload).to be_pending
    expect(overlapping.reload).to be_pending
  end

  describe "emailing the patients" do
    include ActiveJob::TestHelper

    it "enqueues one job for the accepted request and one per auto-rejected request" do
      earlier = request_at(slot, -30.minutes)
      later = request_at(slot, 30.minutes)

      expect { call }.to have_enqueued_job(AppointmentRequests::NotifyPatientJob).exactly(3).times
        .and have_enqueued_job.with(request.id)
        .and have_enqueued_job.with(earlier.id)
        .and have_enqueued_job.with(later.id)
    end

    it "emails each patient in the language they booked in" do
      overlapping = request_at(slot, 30.minutes, locale: "pt")
      ActionMailer::Base.deliveries.clear

      perform_enqueued_jobs { call }

      subjects = ActionMailer::Base.deliveries.to_h { |mail| [ mail.to.first, mail.subject ] }
      expect(subjects[request.patient.email]).to match(/is confirmed\z/)
      expect(subjects[overlapping.patient.email]).to match(/foi recusado\z/)
    end

    it "enqueues none for back-to-back, other nutritionists' or cancelled requests" do
      request_at(slot, -1.hour)
      request_at(slot, service: create(:service))
      request_at(slot, status: :cancelled)

      expect { call }.to have_enqueued_job(AppointmentRequests::NotifyPatientJob).exactly(:once)
        .and have_enqueued_job.with(request.id)
    end

    it "enqueues none for another nutritionist's request" do
      expect { call(as: create(:service).nutritionist) }.not_to have_enqueued_job
    end

    it "enqueues none for an unknown request" do
      expect { call(id: 0) }.not_to have_enqueued_job
    end

    it "enqueues none for an expired request, even with an overlapping one" do
      request.update!(starts_at: now - 1.hour, ends_at: now)
      request_at(now, -30.minutes)

      expect { call }.not_to have_enqueued_job
    end

    it "enqueues none for an already answered request" do
      request.update!(status: :rejected, answered_at: now - 1.hour)

      expect { call }.not_to have_enqueued_job
    end

    it "still accepts, queues the other emails and logs the request when one can't be queued" do
      earlier = request_at(slot, -30.minutes)
      allow(AppointmentRequests::NotifyPatientJob).to receive(:perform_later).and_wrap_original do |original, id|
        raise RedisClient::CannotConnectError, "Redis is down" if id == request.id

        original.call(id)
      end
      allow(Rails.logger).to receive(:error)

      result = nil
      expect { result = call }.to have_enqueued_job(AppointmentRequests::NotifyPatientJob).with(earlier.id).exactly(:once)

      expect(result).to be_success
      expect(request.reload).to be_accepted
      expect(Rails.logger).to have_received(:error).with(/request #{request.id}.*Redis is down/)
    end

    it "enqueues none when the transaction rolls back (time already taken)" do
      request_at(slot, 30.minutes, status: :accepted, answered_at: now - 1.day)
      request_at(slot, -30.minutes)

      expect { call }.not_to have_enqueued_job
    end
  end
end
