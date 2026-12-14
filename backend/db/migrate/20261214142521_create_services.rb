class CreateServices < ActiveRecord::Migration[8.1]
  def change
    create_table :services do |t|
      # The unique (nutritionist_id, name) index below also serves FK lookups.
      t.references :nutritionist, null: false, foreign_key: true, index: false
      t.references :location, null: false, foreign_key: true
      t.string :name, null: false
      t.integer :price_cents, null: false
      t.string :currency, null: false, default: "EUR"
      t.integer :duration_minutes, null: false

      t.timestamps
    end
    add_index :services, [ :nutritionist_id, :name ], unique: true
    add_check_constraint :services, "duration_minutes > 0", name: "services_duration_minutes_positive"
    add_check_constraint :services, "price_cents >= 0", name: "services_price_cents_non_negative"
  end
end
