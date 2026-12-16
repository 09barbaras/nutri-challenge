# A request's nutritionist must be its service's nutritionist. The model
# validates it; the composite FK makes the database refuse it too. It
# needs a unique (id, nutritionist_id) on services to point at.
class AddServiceMatchesNutritionistFk < ActiveRecord::Migration[8.1]
  def change
    add_index :services, %i[id nutritionist_id], unique: true

    add_foreign_key :appointment_requests, :services,
                    column: %i[service_id nutritionist_id],
                    primary_key: %i[id nutritionist_id],
                    name: "appointment_requests_service_matches_nutritionist"
  end
end
