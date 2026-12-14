class Nutritionist < ApplicationRecord
  has_many :services, -> { order(:name) }, dependent: :destroy

  validates :name, :title, presence: true
  validates :license_number, presence: true, uniqueness: true
end
