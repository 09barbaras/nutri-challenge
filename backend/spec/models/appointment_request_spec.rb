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

  it "is in English unless told otherwise" do
    expect(AppointmentRequest.new.locale).to eq("en")
  end

  it { is_expected.to validate_inclusion_of(:locale).in_array(%w[en pt]) }

  it "keeps the language it was made in" do
    request = create(:appointment_request, locale: "pt")

    expect { request.update!(locale: "en") }.to raise_error(ActiveRecord::ReadonlyAttributeError)
    expect(request.reload.locale).to eq("pt")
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

  describe ".overlapping" do
    let(:starts_at) { Time.zone.local(2026, 12, 21, 10, 0) }
    let(:service) { create(:service) }

    def request_from(from, to)
      create(:appointment_request, service:, starts_at: starts_at + from.minutes, ends_at: starts_at + to.minutes)
    end

    it "returns the requests whose time overlaps the range, not the back-to-back ones" do
      inside = request_from(15, 45)
      straddling = request_from(-30, 30)
      covering = request_from(-30, 90)
      before = request_from(-60, 0)
      after = request_from(60, 120)

      result = AppointmentRequest.overlapping(starts_at, starts_at + 1.hour)

      expect(result).to contain_exactly(inside, straddling, covering)
      expect(result).not_to include(before, after)
    end
  end

  describe ".accepted_overlapping" do
    let(:starts_at) { Time.zone.local(2026, 12, 21, 10, 0) }
    let(:service) { create(:service) }

    def request(status, service: self.service, from: 0)
      create(:appointment_request, service:, status:, starts_at: starts_at + from.minutes,
                                   ends_at: starts_at + (from + 30).minutes)
    end

    it "returns only the nutritionist's accepted requests that overlap the range" do
      accepted = request(:accepted)
      request(:pending)
      request(:accepted, service: create(:service))
      request(:accepted, from: 60)

      expect(AppointmentRequest.accepted_overlapping(service.nutritionist_id, starts_at, starts_at + 1.hour))
        .to contain_exactly(accepted)
    end
  end

  describe ".overlapping_pending_counts" do
    let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
    let(:slot) { now + 1.day }
    let(:service) { create(:service) }

    def request_at(starts_at, service: self.service, **attributes)
      create(:appointment_request, service:, starts_at:, ends_at: starts_at + 1.hour, **attributes)
    end

    it "counts, per request, the other answerable requests Accept would reject" do
      request = request_at(slot)
      overlapping = request_at(slot + 30.minutes)
      request_at(slot - 30.minutes)
      request_at(slot + 1.hour) # back-to-back
      request_at(slot, status: :cancelled)
      request_at(slot, status: :rejected, answered_at: now)
      request_at(slot, service: create(:service)) # another nutritionist's
      alone = request_at(slot + 5.hours)

      counts = AppointmentRequest.overlapping_pending_counts([ request, overlapping, alone ], now:)

      expect(counts).to eq(request.id => 2, overlapping.id => 2)
    end

    it "ignores pending requests that have already started" do
      request = request_at(now + 15.minutes)
      request_at(now - 30.minutes)

      expect(AppointmentRequest.overlapping_pending_counts([ request ], now:)).to eq({})
    end
  end

  describe ".reject_pending" do
    let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
    let(:service) { create(:service) }

    def request_at(starts_at, **attributes)
      create(:appointment_request, service:, starts_at:, ends_at: starts_at + 1.hour, **attributes)
    end

    it "rejects the pending future requests in the set, stamps them and returns their ids" do
      first = request_at(now + 1.day)
      second = request_at(now + 2.days)

      ids = AppointmentRequest.where(id: [ first, second ]).reject_pending(now:)

      expect(ids).to contain_exactly(first.id, second.id)
      [ first, second ].each do |request|
        expect(request.reload).to be_rejected
        expect(request.answered_at).to eq(now)
        expect(request.updated_at).to eq(now)
      end
    end

    it "skips past, answered and cancelled requests" do
      past = request_at(now - 1.hour)
      accepted = request_at(now + 1.day, status: :accepted, answered_at: now - 1.day)
      cancelled = request_at(now + 2.days, status: :cancelled)

      ids = AppointmentRequest.all.reject_pending(now:)

      expect(ids).to be_empty
      expect(past.reload).to be_pending
      expect(accepted.reload).to be_accepted
      expect(accepted.answered_at).to eq(now - 1.day)
      expect(cancelled.reload).to be_cancelled
    end

    it "leaves requests outside the set alone" do
      inside = request_at(now + 1.day)
      outside = request_at(now + 2.days)

      AppointmentRequest.where(id: inside).reject_pending(now:)

      expect(outside.reload).to be_pending
    end
  end

  describe ".accept_pending" do
    let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }
    let(:service) { create(:service) }

    def request_at(starts_at, **attributes)
      create(:appointment_request, service:, starts_at:, ends_at: starts_at + 1.hour, **attributes)
    end

    it "accepts a pending future request, stamps it and returns its id" do
      request = request_at(now + 1.day)

      ids = AppointmentRequest.where(id: request).accept_pending(now:)

      expect(ids).to eq([ request.id ])
      expect(request.reload).to be_accepted
      expect(request.answered_at).to eq(now)
      expect(request.updated_at).to eq(now)
    end

    it "skips past, answered and cancelled requests" do
      past = request_at(now - 1.hour)
      rejected = request_at(now + 1.day, status: :rejected, answered_at: now - 1.day)
      cancelled = request_at(now + 2.days, status: :cancelled)

      ids = AppointmentRequest.all.accept_pending(now:)

      expect(ids).to be_empty
      expect(past.reload).to be_pending
      expect(rejected.reload).to be_rejected
      expect(cancelled.reload).to be_cancelled
    end
  end

  describe "database constraints" do
    let(:request) { create(:appointment_request) }

    it "rejects an end not after the start" do
      expect { request.update_column(:ends_at, request.starts_at) }
        .to raise_error(ActiveRecord::CheckViolation, /appointment_requests_ends_after_start/)
    end

    it "rejects a nutritionist that doesn't match the service" do
      expect { request.update_column(:nutritionist_id, create(:nutritionist).id) }
        .to raise_error(ActiveRecord::InvalidForeignKey, /appointment_requests_service_matches_nutritionist/)
    end

    it "rejects an answered status without answered_at" do
      expect { request.update_column(:status, "accepted") }
        .to raise_error(ActiveRecord::CheckViolation, /appointment_requests_answered_at_matches_status/)
    end

    it "rejects answered_at on a request that isn't answered" do
      expect { request.update_column(:answered_at, Time.current) }
        .to raise_error(ActiveRecord::CheckViolation, /appointment_requests_answered_at_matches_status/)
    end

    it "rejects a language the app doesn't speak" do
      # update_all: straight to SQL, past attr_readonly.
      expect { AppointmentRequest.where(id: request.id).update_all(locale: "fr") }
        .to raise_error(ActiveRecord::CheckViolation, /appointment_requests_locale_known/)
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

    describe "no overlapping accepted requests per nutritionist" do
      let(:accepted) { create(:appointment_request, status: :accepted) }

      def request_at(starts_at, status:, service: accepted.service)
        build(:appointment_request, service:, status:, starts_at:)
      end

      it "rejects an accepted request that overlaps an accepted one" do
        overlapping = request_at(accepted.starts_at + 15.minutes, status: :accepted)

        expect { overlapping.save! }
          .to raise_error(ActiveRecord::ExclusionViolation, /appointment_requests_no_overlapping_accepted/)
      end

      it "allows back-to-back accepted requests" do
        back_to_back = request_at(accepted.ends_at, status: :accepted)

        expect { back_to_back.save! }.not_to raise_error
      end

      it "ignores requests that are not accepted" do
        %i[pending rejected cancelled].each do |status|
          expect { request_at(accepted.starts_at, status:).save! }.not_to raise_error
        end
      end

      it "allows overlapping accepted requests for different nutritionists" do
        other = request_at(accepted.starts_at, status: :accepted, service: create(:service))

        expect { other.save! }.not_to raise_error
      end
    end
  end
end
