FactoryBot.define do
  factory :service do
    nutritionist
    location
    name { "Follow-up consultation" }
    price_cents { 2500 }
    duration_minutes { 45 }
  end
end
