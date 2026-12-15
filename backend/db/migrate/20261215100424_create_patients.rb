class CreatePatients < ActiveRecord::Migration[8.1]
  def change
    create_table :patients do |t|
      t.string :name, null: false
      # Stored normalised (stripped, lowercased) by the model, so a plain
      # unique index is enough: no citext.
      t.string :email, null: false

      t.timestamps
    end
    add_index :patients, :email, unique: true
  end
end
