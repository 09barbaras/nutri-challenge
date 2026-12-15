class Nutritionist < ApplicationRecord
  has_many :services, dependent: :destroy
  has_many :appointment_requests, dependent: :destroy

  # Every nutritionist by name, each with pending_count: their upcoming
  # pending requests, counted in one correlated subquery (no N+1).
  def self.with_pending_count
    pending_count = AppointmentRequest.upcoming_pending.unscope(:order)
      .where(AppointmentRequest.arel_table[:nutritionist_id].eq(arel_table[:id]))
      .select(Arel.star.count)

    select(arel_table[Arel.star], pending_count.arel.as("pending_count")).order(:name)
  end

  validates :name, :title, presence: true
  validates :license_number, presence: true, uniqueness: true
end
