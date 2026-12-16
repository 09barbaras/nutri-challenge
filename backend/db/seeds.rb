# Nutritionists, locations and services are create-only: each is looked up
# by its natural key and created when missing, so local edits and records
# created by hand survive. Seed patients and their requests are kept current
# instead: patients are renamed, and each patient's pending request moves to
# dates relative to today (see below). `bin/setup` runs this every time;
# `bin/setup --reset` starts again from the seed data.

# Hard-coded coordinates (no geocoding). Several services share a location.
locations = {
  braga_centro:   { name: "Clínica Nutri Braga",  address: "Avenida da Liberdade 120",         city: "Braga",     lat: 41.5470, lng: -8.4220 },
  braga_gualtar:  { name: nil,                    address: "Rua Nova de Santa Cruz 210",       city: "Braga",     lat: 41.5600, lng: -8.3970 },
  porto_boavista: { name: "Clínica Boavista",     address: "Avenida da Boavista 1500",         city: "Porto",     lat: 41.1590, lng: -8.6370 },
  porto_baixa:    { name: nil,                    address: "Rua de Santa Catarina 300",        city: "Porto",     lat: 41.1500, lng: -8.6060 },
  lisboa:         { name: "Clínica Avenidas",     address: "Avenida da República 50",          city: "Lisboa",    lat: 38.7400, lng: -9.1460 },
  coimbra:        { name: "Espaço Saúde Coimbra", address: "Rua Ferreira Borges 85",           city: "Coimbra",   lat: 40.2090, lng: -8.4290 },
  leiria:         { name: nil,                    address: "Avenida Heróis de Angola 70",      city: "Leiria",    lat: 39.7460, lng: -8.8070 },
  faro:           { name: "Clínica do Sul",       address: "Rua de Santo António 40",          city: "Faro",      lat: 37.0170, lng: -7.9350 },
  aveiro:         { name: nil,                    address: "Avenida Dr. Lourenço Peixinho 90", city: "Aveiro",    lat: 40.6420, lng: -8.6440 },
  guimaraes:      { name: "Consultório Toural",   address: "Largo do Toural 15",               city: "Guimarães", lat: 41.4420, lng: -8.2950 }
}

# Services: [name, location key, price_cents, duration_minutes]
nutritionists = [
  { license_number: "2963N", name: "Ana Rodrigues", title: "Dietitian", avatar: "avatar-02",
    services: [ [ "First appointment", :braga_centro, 4500, 60 ], [ "Follow-up", :braga_centro, 3000, 30 ],
                [ "Weight management", :guimaraes, 5000, 60 ] ] },
  { license_number: "1847N", name: "João Ferreira", title: "Nutritionist", avatar: "avatar-01",
    services: [ [ "First appointment", :porto_boavista, 5000, 60 ], [ "Follow-up", :porto_boavista, 3500, 45 ],
                [ "Sports nutrition", :porto_baixa, 6000, 60 ] ] },
  { license_number: "3312N", name: "Marta Costa", title: "Dietitian", avatar: "avatar-11",
    services: [ [ "Plant-based nutrition", :lisboa, 5500, 60 ], [ "Follow-up", :lisboa, 3500, 30 ] ] },
  { license_number: "2210N", name: "Rui Almeida", title: "Nutritionist", avatar: nil,
    services: [ [ "Sports nutrition", :braga_gualtar, 6000, 75 ] ] },
  { license_number: "4105N", name: "Inês Sousa", title: "Dietitian", avatar: "avatar-15",
    services: [ [ "First appointment", :coimbra, 4000, 60 ], [ "Follow-up", :coimbra, 2500, 30 ],
                [ "Pediatric nutrition", :aveiro, 5000, 60 ], [ "Weight management", :coimbra, 4500, 45 ] ] },
  { license_number: "1598N", name: "Pedro Martins", title: "Nutritionist", avatar: "avatar-08",
    services: [ [ "Weight management", :leiria, 4500, 60 ], [ "Follow-up", :leiria, 3000, 30 ] ] },
  { license_number: "3876N", name: "Beatriz Gonçalves", title: "Dietitian", avatar: "avatar-03",
    services: [ [ "First appointment", :faro, 5000, 60 ], [ "Plant-based nutrition", :faro, 5500, 60 ],
                [ "Follow-up", :lisboa, 4000, 45 ] ] },
  { license_number: "2754N", name: "Tiago Oliveira", title: "Nutritionist", avatar: nil,
    services: [ [ "Sports nutrition", :porto_boavista, 7000, 90 ] ] },
  { license_number: "4421N", name: "Catarina Lopes", title: "Dietitian", avatar: "avatar-02",
    services: [ [ "Pregnancy nutrition", :braga_centro, 6000, 60 ], [ "Follow-up", :braga_centro, 3500, 30 ] ] },
  { license_number: "1963N", name: "Miguel Santos", title: "Nutritionist", avatar: "avatar-01",
    services: [ [ "First appointment", :aveiro, 4000, 60 ], [ "Weight management", :aveiro, 4500, 45 ],
                [ "Sports nutrition", :coimbra, 6500, 75 ] ] },
  { license_number: "3540N", name: "Sofia Pereira", title: "Dietitian", avatar: nil,
    services: [ [ "Pediatric nutrition", :guimaraes, 5000, 60 ], [ "Follow-up", :guimaraes, 3000, 30 ],
                [ "First appointment", :braga_gualtar, 4500, 60 ] ] },
  { license_number: "2689N", name: "André Carvalho", title: "Nutritionist", avatar: "avatar-08",
    services: [ [ "Weight management", :lisboa, 5000, 60 ] ] },
  { license_number: "4017N", name: "Mariana Ribeiro", title: "Dietitian", avatar: "avatar-15",
    services: [ [ "First appointment", :porto_baixa, 4500, 60 ], [ "Follow-up", :porto_baixa, 3000, 30 ],
                [ "Plant-based nutrition", :porto_boavista, 5500, 60 ], [ "Pediatric nutrition", :porto_baixa, 5000, 45 ] ] },
  { license_number: "1732N", name: "Diogo Fernandes", title: "Nutritionist", avatar: nil,
    services: [ [ "Sports nutrition", :leiria, 6000, 60 ], [ "First appointment", :faro, 3500, 45 ] ] },
  { license_number: "3198N", name: "Joana Marques", title: "Dietitian", avatar: nil,
    services: [ [ "Eating disorders support", :coimbra, 8000, 90 ], [ "Follow-up", :coimbra, 4000, 60 ] ] }
]

point = RGeo::Geographic.spherical_factory(srid: 4326)

location_records = locations.transform_values do |attrs|
  Location.find_or_create_by!(address: attrs[:address], city: attrs[:city]) do |location|
    location.name = attrs[:name]
    location.coords = point.point(attrs[:lng], attrs[:lat])
  end
end

nutritionists.each do |attrs|
  nutritionist = Nutritionist.find_or_create_by!(license_number: attrs[:license_number]) do |record|
    record.name = attrs[:name]
    record.title = attrs[:title]
    record.avatar_url = attrs[:avatar] && "/avatars/#{attrs[:avatar]}.svg"
  end

  attrs[:services].each do |name, location_key, price_cents, duration_minutes|
    nutritionist.services.find_or_create_by!(name: name) do |service|
      service.location = location_records.fetch(location_key)
      service.price_cents = price_cents
      service.duration_minutes = duration_minutes
    end
  end
end

# Accepted requests on the next two weekdays (Lisbon), so "This time is no
# longer available" can be tried before nutritionists can accept (F3).
# Keyed by patient + start: a later run adds new upcoming ones and leaves
# the older ones as history.
# Seed patients have real names (their initials show on request cards);
# the email keys them, so a run also renames patients seeded before.
seed_patient_names = [
  "Marta Sousa", "Tiago Martins", "Inês Carvalho", "Pedro Gomes", "Sofia Ribeiro",
  "Miguel Santos", "Beatriz Costa", "Duarte Pinto", "Carolina Alves", "Rafael Moreira",
  "Leonor Teixeira", "Gonçalo Rocha", "Mariana Freitas", "Diogo Cardoso"
]
seed_patient = lambda do |n|
  Patient.find_or_initialize_by(email: "seed-patient-#{n}@example.com").tap do |patient|
    patient.update!(name: seed_patient_names.fetch(n - 1))
  end
end

seed_patients = (1..3).map { |n| seed_patient.call(n) }

next_weekdays = (Date.current + 1..).lazy.reject { |day| day.saturday? || day.sunday? }.first(5)

[
  [ "1847N", seed_patients[0], next_weekdays[0], 10 ],
  [ "1847N", seed_patients[1], next_weekdays[1], 14 ],
  [ "2210N", seed_patients[2], next_weekdays[0], 10 ],
  [ "2210N", seed_patients[0], next_weekdays[1], 14 ]
].each do |license_number, patient, day, hour|
  service = Nutritionist.find_by!(license_number:).services.order(:id).first
  starts_at = Time.zone.local(day.year, day.month, day.day, hour)

  AppointmentRequest.find_or_create_by!(patient:, starts_at:) do |request|
    request.service = service
    request.nutritionist = service.nutritionist
    request.ends_at = starts_at + service.duration_minutes.minutes
    request.status = :accepted
    request.answered_at = Time.current
  end
end

# Pending requests for the nutritionist pages (F3), on the 3rd to 5th
# weekdays from today so none overlaps the accepted ones above. 1847N
# gets enough for 3 carousel pages, an overlapping group of 3 (accepting
# one rejects the other two), a back-to-back pair (accepting one keeps
# the other) and one already past (hidden). Each patient has one pending request, found by
# patient: a later run moves it to the new dates instead of adding one.
previous_weekday = (Date.current - 1).downto(Date.current - 7).find { |day| !day.saturday? && !day.sunday? }
third_weekday, fourth_weekday, fifth_weekday = next_weekdays.last(3)

[
  [ 4, "1847N", "First appointment", third_weekday, 10, 0 ],
  [ 5, "1847N", "Sports nutrition", third_weekday, 10, 0 ],
  [ 6, "1847N", "Follow-up", third_weekday, 10, 30 ],
  [ 7, "1847N", "First appointment", third_weekday, 14, 0 ],
  [ 8, "1847N", "First appointment", third_weekday, 15, 0 ],
  [ 9, "1847N", "Follow-up", fourth_weekday, 9, 0 ],
  [ 10, "1847N", "First appointment", fifth_weekday, 11, 0 ],
  # 17:00: earlier runs left accepted requests at 10:00 and 14:00 on
  # what is now the past, so this slot never clashes with them.
  [ 11, "1847N", "First appointment", previous_weekday, 17, 0 ],
  [ 12, "2210N", "Sports nutrition", fourth_weekday, 10, 0 ],
  [ 13, "2210N", "Sports nutrition", fifth_weekday, 15, 0 ],
  [ 14, "4421N", "Follow-up", third_weekday, 9, 0 ]
].each do |n, license_number, service_name, day, hour, minute|
  patient = seed_patient.call(n)
  service = Nutritionist.find_by!(license_number:).services.find_by!(name: service_name)
  starts_at = Time.zone.local(day.year, day.month, day.day, hour, minute)

  AppointmentRequest.pending.find_or_initialize_by(patient:).update!(
    service:, nutritionist: service.nutritionist,
    starts_at:, ends_at: starts_at + service.duration_minutes.minutes
  )
end

puts "Nutritionists: #{Nutritionist.count}"
puts "Locations: #{Location.count}"
puts "Services: #{Service.count}"
puts "Accepted requests: #{AppointmentRequest.accepted.count}"
puts "Pending requests: #{AppointmentRequest.pending.count}"
