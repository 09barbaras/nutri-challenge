class CreateNutritionists < ActiveRecord::Migration[8.1]
  def change
    create_table :nutritionists do |t|
      t.string :name, null: false
      t.string :title, null: false
      t.string :license_number, null: false
      t.string :avatar_url

      t.timestamps
    end
    add_index :nutritionists, :license_number, unique: true
  end
end
