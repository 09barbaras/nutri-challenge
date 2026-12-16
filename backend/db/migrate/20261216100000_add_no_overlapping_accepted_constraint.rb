# A nutritionist can't have two accepted requests at the same time.
# '[)' ranges, so back-to-back appointments don't overlap.
class AddNoOverlappingAcceptedConstraint < ActiveRecord::Migration[8.1]
  def change
    enable_extension "btree_gist"

    add_exclusion_constraint :appointment_requests,
                             "nutritionist_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&",
                             using: :gist,
                             where: "status = 'accepted'",
                             name: "appointment_requests_no_overlapping_accepted"
  end
end
