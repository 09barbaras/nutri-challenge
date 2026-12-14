class CreateLocations < ActiveRecord::Migration[8.1]
  def change
    create_table :locations do |t|
      t.string :name
      t.string :address, null: false
      t.string :city, null: false
      t.st_point :coords, geographic: true, srid: 4326, null: false

      t.timestamps
    end
    add_index :locations, [ :address, :city ], unique: true
  end
end
