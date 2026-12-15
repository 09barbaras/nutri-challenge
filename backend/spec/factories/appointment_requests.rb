FactoryBot.define do
  factory :appointment_request do
    patient
    service
    nutritionist { service.nutritionist }
    starts_at { Time.zone.now.next_occurring(:monday).change(hour: 10) }
    ends_at { starts_at + service.duration_minutes.minutes }
  end
end
