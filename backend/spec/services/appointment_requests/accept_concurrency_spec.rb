require "rails_helper"

# Threads see each other's rows through real commits (see Concurrency).
RSpec.describe AppointmentRequests::Accept, "under concurrency", :concurrency do
  # Tuesday 15 December 2026, 10:00 in Lisbon; the slot is the next morning.
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
  let(:slot) { now + 1.day }
  let(:service) { create(:service) }
  let(:nutritionist) { service.nutritionist }
  let!(:request) { request_at(slot) }

  def request_at(starts_at)
    create(:appointment_request, service:, starts_at:, ends_at: starts_at + 1.hour)
  end

  def accept(target = request)
    described_class.call(nutritionist:, id: target.id, now:)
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
