class Nutritionist < ApplicationRecord
  # Like Location and Patient: a nutritionist with services or requests
  # is kept, not destroyed along with them.
  has_many :services, dependent: :restrict_with_error
  has_many :appointment_requests, dependent: :restrict_with_error

  # Every nutritionist by name, each with pending_count: their upcoming
  # pending requests, counted in one correlated subquery (no N+1).
  def self.with_pending_count
    pending_count = AppointmentRequest.upcoming_pending.unscope(:order)
      .where(AppointmentRequest.arel_table[:nutritionist_id].eq(arel_table[:id]))
      .select(Arel.star.count)

    select(arel_table[Arel.star], pending_count.arel.as("pending_count")).order(:name)
  end

  # avatar_url is stored as a path (/avatars/…); the API prefixes the
  # request's base URL so the client gets a full URL wherever it's served.
  def avatar_url_from(base_url)
    avatar_url && "#{base_url}#{avatar_url}"
  end

  validates :name, :title, presence: true
  validates :license_number, presence: true, uniqueness: true
end
