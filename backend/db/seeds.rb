# Idempotent: every record is found by its natural key and updated in
# place, so running `bin/rails db:seed` again changes nothing.

NUTRITIONISTS = [
  { license_number: "2963N", name: "Ana Rodrigues",     title: "Dietitian",    avatar: "avatar-02" },
  { license_number: "1847N", name: "João Ferreira",     title: "Nutritionist", avatar: "avatar-01" },
  { license_number: "3312N", name: "Marta Costa",       title: "Dietitian",    avatar: "avatar-11" },
  { license_number: "2210N", name: "Rui Almeida",       title: "Nutritionist", avatar: nil },
  { license_number: "4105N", name: "Inês Sousa",        title: "Dietitian",    avatar: "avatar-15" },
  { license_number: "1598N", name: "Pedro Martins",     title: "Nutritionist", avatar: "avatar-08" },
  { license_number: "3876N", name: "Beatriz Gonçalves", title: "Dietitian",    avatar: "avatar-03" },
  { license_number: "2754N", name: "Tiago Oliveira",    title: "Nutritionist", avatar: nil },
  { license_number: "4421N", name: "Catarina Lopes",    title: "Dietitian",    avatar: "avatar-02" },
  { license_number: "1963N", name: "Miguel Santos",     title: "Nutritionist", avatar: "avatar-01" },
  { license_number: "3540N", name: "Sofia Pereira",     title: "Dietitian",    avatar: nil },
  { license_number: "2689N", name: "André Carvalho",    title: "Nutritionist", avatar: "avatar-08" },
  { license_number: "4017N", name: "Mariana Ribeiro",   title: "Dietitian",    avatar: "avatar-15" },
  { license_number: "1732N", name: "Diogo Fernandes",   title: "Nutritionist", avatar: nil },
  { license_number: "3198N", name: "Joana Marques",     title: "Dietitian",    avatar: nil }
].freeze

NUTRITIONISTS.each do |attrs|
  nutritionist = Nutritionist.find_or_initialize_by(license_number: attrs[:license_number])
  nutritionist.update!(
    name: attrs[:name],
    title: attrs[:title],
    avatar_url: attrs[:avatar] && "/avatars/#{attrs[:avatar]}.svg"
  )
end

puts "Nutritionists: #{Nutritionist.count}"
