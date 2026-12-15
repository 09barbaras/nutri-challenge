# A request as the nutritionist sees it on their requests page: who asked,
# for which service and when.
class NutritionistRequestSerializer
  include Alba::Resource

  attributes :id

  attribute(:starts_at) { |request| request.starts_at.iso8601 }
  attribute(:ends_at) { |request| request.ends_at.iso8601 }

  one :patient, resource: PatientSerializer

  attribute(:service) { |request| request.service.slice(:id, :name) }
end
