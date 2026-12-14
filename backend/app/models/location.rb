class Location < ApplicationRecord
  has_many :services, dependent: :restrict_with_error

  validates :address, :city, :coords, presence: true
  validates :address, uniqueness: { scope: :city }
end
