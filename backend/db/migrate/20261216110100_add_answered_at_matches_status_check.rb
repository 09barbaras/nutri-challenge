# answered_at is stamped when a nutritionist accepts or rejects, and only
# then: set exactly when the status is accepted or rejected.
class AddAnsweredAtMatchesStatusCheck < ActiveRecord::Migration[8.1]
  def change
    add_check_constraint :appointment_requests,
                         "(answered_at IS NOT NULL) = (status IN ('accepted', 'rejected'))",
                         name: "appointment_requests_answered_at_matches_status"
  end
end
