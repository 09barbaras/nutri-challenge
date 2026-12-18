# A request as the nutritionist sees it on their requests page: who asked,
# for which service and when.
class NutritionistRequestSerializer
  include Alba::Resource
  helper Iso8601Attributes

  attributes :id

  iso8601_attributes :starts_at, :ends_at

  one :patient, resource: PatientSerializer

  attribute(:service) { |request| request.service.slice(:id, :name) }

  # Only in the list, where the request is still pending: how many requests
  # accepting it would reject (see AppointmentRequest.overlapping_pending_counts).
  attribute :overlapping_pending_count, if: proc { params.key?(:overlapping_pending_counts) } do |request|
    params[:overlapping_pending_counts].fetch(request.id, 0)
  end
end
