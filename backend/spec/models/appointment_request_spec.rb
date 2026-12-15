require "rails_helper"

RSpec.describe AppointmentRequest, type: :model do
  subject { build(:appointment_request) }

  it { is_expected.to belong_to(:patient) }
  it { is_expected.to belong_to(:nutritionist) }
  it { is_expected.to belong_to(:service) }

  it { is_expected.to validate_presence_of(:starts_at) }
  it { is_expected.to validate_presence_of(:ends_at) }
  it { is_expected.to have_db_index([ :nutritionist_id, :status, :starts_at ]) }

  it do
    is_expected.to define_enum_for(:status)
      .with_values(pending: "pending", accepted: "accepted", rejected: "rejected", cancelled: "cancelled")
      .backed_by_column_of_type(:enum)
  end

  it "starts as pending" do
    expect(AppointmentRequest.new).to be_pending
  end

  it "rejects a nutritionist other than the service's" do
    request = build(:appointment_request, nutritionist: create(:nutritionist))

    expect(request).not_to be_valid
    expect(request.errors[:nutritionist]).to include("must match the service's nutritionist")
  end

  it "rejects an end before the start" do
    request = build(:appointment_request)
    request.ends_at = request.starts_at

    expect(request).not_to be_valid
    expect(request.errors[:ends_at]).to include("must be after the start")
  end

  describe ".upcoming_pending" do
    it "returns pending requests that start in the future, soonest first" do
      later = create(:appointment_request, starts_at: 2.weeks.from_now.change(hour: 10))
      sooner = create(:appointment_request, starts_at: 1.week.from_now.change(hour: 10))
      past = create(:appointment_request)
      past.update_columns(starts_at: 1.hour.ago, ends_at: 30.minutes.ago)
      create(:appointment_request, status: :accepted)
      create(:appointment_request, status: :rejected)
      create(:appointment_request, status: :cancelled)

      expect(AppointmentRequest.upcoming_pending).to eq([ sooner, later ])
    end

    it "breaks ties on the same start by id, so pages never repeat or skip one" do
      starts_at = 1.week.from_now.change(hour: 10)
      requests = Array.new(3) { create(:appointment_request, starts_at:) }

      expect(AppointmentRequest.upcoming_pending.to_sql).to match(/ORDER BY .*starts_at.* ASC, .*id.* ASC/)
      expect(AppointmentRequest.upcoming_pending).to eq(requests)
    end

    it "leaves out a request starting right now, which can no longer be answered" do
      freeze_time do
        now = create(:appointment_request)
        now.update_columns(starts_at: Time.current, ends_at: 30.minutes.from_now)

        expect(AppointmentRequest.upcoming_pending).to be_empty
      end
    end
  end

  describe "database constraints" do
    let(:request) { create(:appointment_request) }

    it "rejects an end not after the start" do
      expect { request.update_column(:ends_at, request.starts_at) }
        .to raise_error(ActiveRecord::CheckViolation, /appointment_requests_ends_after_start/)
    end

    it "rejects an unknown status" do
      expect { request.update_column(:status, "maybe") }
        .to raise_error(ActiveRecord::StatementInvalid, /appointment_request_status/)
    end

    it "rejects a second pending request for the same patient" do
      expect { create(:appointment_request, patient: request.patient) }
        .to raise_error(ActiveRecord::RecordNotUnique, /index_appointment_requests_one_pending_per_patient/)
    end

    it "allows a new pending request once the old one is no longer pending" do
      request.cancelled!

      expect { create(:appointment_request, patient: request.patient) }.not_to raise_error
    end
  end
end
