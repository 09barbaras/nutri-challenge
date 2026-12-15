# A patient has at most one pending request; a new one replaces the old.
class AddOnePendingPerPatientIndex < ActiveRecord::Migration[8.1]
  def change
    add_index :appointment_requests, :patient_id,
              unique: true, where: "status = 'pending'",
              name: "index_appointment_requests_one_pending_per_patient"
  end
end
