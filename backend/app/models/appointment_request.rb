class AppointmentRequest < ApplicationRecord
  belongs_to :patient
  belongs_to :nutritionist
  belongs_to :service

  enum :status, {
    pending: "pending", accepted: "accepted", rejected: "rejected", cancelled: "cancelled"
  }, default: :pending, validate: true

  # What a nutritionist still has to answer: a pending request whose time
  # has passed is hidden (and can't be answered), so it isn't counted.
  scope :upcoming_pending, -> { pending.where(arel_table[:starts_at].gt(Time.current)).order(:starts_at, :id) }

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
