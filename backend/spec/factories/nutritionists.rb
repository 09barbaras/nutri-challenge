FactoryBot.define do
  factory :nutritionist do
    name { "#{Faker::Name.first_name} #{Faker::Name.last_name}" }
    title { "Dietitian" }
    sequence(:license_number) { |n| "#{1000 + n}N" }
    avatar_url { nil }
  end
end
