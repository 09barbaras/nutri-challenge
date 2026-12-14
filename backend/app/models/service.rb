class Service < ApplicationRecord
  belongs_to :nutritionist
  belongs_to :location

  validates :name, :currency, presence: true
  validates :name, uniqueness: { scope: :nutritionist_id }
  validates :price_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :duration_minutes, numericality: { only_integer: true, greater_than: 0 }
end
