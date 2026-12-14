class Location < ApplicationRecord
  validates :address, :city, :coords, presence: true
  validates :address, uniqueness: { scope: :city }
end
