class Nutritionist < ApplicationRecord
  validates :name, :title, presence: true
  validates :license_number, presence: true, uniqueness: true
end
