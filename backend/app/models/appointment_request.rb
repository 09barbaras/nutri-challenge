class AppointmentRequest < ApplicationRecord
  belongs_to :patient
  belongs_to :nutritionist
  belongs_to :service

  enum :status, {
    pending: "pending", accepted: "accepted", rejected: "rejected", cancelled: "cancelled"
  }, default: :pending, validate: true

  # Pending and not started: the only requests a nutritionist can answer.
  # A pending request whose time has passed is hidden and can't be answered.
  scope :answerable, ->(now = Time.current) { pending.where(arel_table[:starts_at].gt(now)) }

  # Requests whose time overlaps [starts_at, ends_at). Half-open, like the
  # exclusion constraint, so back-to-back requests don't overlap.
  scope :overlapping, ->(starts_at, ends_at) { where("starts_at < ? AND ends_at > ?", ends_at, starts_at) }

  # What a nutritionist still has to answer, soonest first.
  scope :upcoming_pending, -> { answerable.order(:starts_at, :id) }

  # For each of these requests, how many of the nutritionist's other
  # answerable requests overlap it: the ones Accept would reject. One grouped
  # query; requests with none are left out of the hash.
  def self.overlapping_pending_counts(ids, now: Time.current)
    where(id: ids)
      .joins(<<~SQL)
        JOIN appointment_requests others
          ON others.nutritionist_id = appointment_requests.nutritionist_id
         AND others.id <> appointment_requests.id
         AND others.starts_at < appointment_requests.ends_at
         AND others.ends_at > appointment_requests.starts_at
      SQL
      .where("others.status = 'pending' AND others.starts_at > ?", now)
      .group(:id)
      .count
  end

  # Rejects the answerable requests in this scope and returns their ids.
  # Used by Reject (one request) and Accept (the overlapping ones). The rows
  # are locked first, so a concurrent answer is waited for and a request no
  # longer pending is skipped, never overwritten. update_all skips
  # validations and callbacks on purpose: only status and timestamps change.
  def self.reject_pending(now: Time.current)
    transaction do
      ids = answerable(now).order(:id).lock.ids
      where(id: ids).update_all(status: "rejected", answered_at: now, updated_at: now)
      ids
    end
  end

  validates :starts_at, :ends_at, presence: true
  validate :ends_after_start
  validate :nutritionist_matches_service

  private

  def ends_after_start
    return if starts_at.blank? || ends_at.blank? || ends_at > starts_at

    errors.add(:ends_at, "must be after the start")
  end

  def nutritionist_matches_service
    return if service.blank? || nutritionist_id == service.nutritionist_id

    errors.add(:nutritionist, "must match the service's nutritionist")
  end
end
