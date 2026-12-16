FactoryBot.define do
  factory :appointment_request do
    patient
    service
    nutritionist { service.nutritionist }
    starts_at { Time.zone.now.next_occurring(:monday).change(hour: 10) }
    ends_at { starts_at + service.duration_minutes.minutes }
    status { :pending }
    # The database requires it exactly for answered requests.
    answered_at { Time.current if %w[accepted rejected].include?(status.to_s) }
  end
end
