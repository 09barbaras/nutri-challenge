class Service < ApplicationRecord
  belongs_to :nutritionist
  belongs_to :location
  has_many :appointment_requests, dependent: :restrict_with_error

  validates :name, :currency, presence: true
  validates :name, uniqueness: { scope: :nutritionist_id }
  validates :price_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :duration_minutes, numericality: { only_integer: true, greater_than: 0 }

  # When an appointment for this service that starts at starts_at ends.
  def ends_at_for(starts_at)
    starts_at + duration_minutes.minutes
  end
end
