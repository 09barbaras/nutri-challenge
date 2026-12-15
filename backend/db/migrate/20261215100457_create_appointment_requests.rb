class CreateAppointmentRequests < ActiveRecord::Migration[8.1]
  def change
    create_enum :appointment_request_status, %w[pending accepted rejected cancelled]

    create_table :appointment_requests do |t|
      t.references :patient, null: false, foreign_key: true
      # Denormalised from the service: the nutritionist's requests page and
      # the overlap rule both query by it. The index below covers FK lookups.
      t.references :nutritionist, null: false, foreign_key: true, index: false
      t.references :service, null: false, foreign_key: true
      t.timestamptz :starts_at, null: false
      t.timestamptz :ends_at, null: false
      t.enum :status, enum_type: :appointment_request_status, null: false, default: "pending"
      t.timestamptz :answered_at
      t.timestamptz :notified_at

      t.timestamps
    end
    add_index :appointment_requests, [ :nutritionist_id, :status, :starts_at ]
    add_check_constraint :appointment_requests, "ends_at > starts_at",
                         name: "appointment_requests_ends_after_start"
  end
end
