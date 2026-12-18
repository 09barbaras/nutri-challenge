class AppointmentRequestSerializer
  include Alba::Resource
  helper Iso8601Attributes

  attributes :id, :status, :service_id, :nutritionist_id

  iso8601_attributes :starts_at, :ends_at

  one :patient, resource: PatientSerializer
end
