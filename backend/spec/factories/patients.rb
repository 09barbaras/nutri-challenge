FactoryBot.define do
  factory :patient do
    name { "#{Faker::Name.first_name} #{Faker::Name.last_name}" }
    sequence(:email) { |n| "patient#{n}@example.com" }
  end
end
