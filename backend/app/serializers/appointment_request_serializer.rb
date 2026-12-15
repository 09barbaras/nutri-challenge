class AppointmentRequestSerializer
  include Alba::Resource

  attributes :id, :status, :service_id, :nutritionist_id

  attribute(:starts_at) { |request| request.starts_at.iso8601 }
  attribute(:ends_at) { |request| request.ends_at.iso8601 }

  one :patient, resource: PatientSerializer
end
