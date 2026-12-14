# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_14_142521) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"
  enable_extension "postgis"

  create_table "locations", force: :cascade do |t|
    t.string "name"
    t.string "address", null: false
    t.string "city", null: false
    t.geography "coords", limit: {srid: 4326, type: "st_point", geographic: true}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["address", "city"], name: "index_locations_on_address_and_city", unique: true
  end

  create_table "nutritionists", force: :cascade do |t|
    t.string "name", null: false
    t.string "title", null: false
    t.string "license_number", null: false
    t.string "avatar_url"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["license_number"], name: "index_nutritionists_on_license_number", unique: true
  end

  create_table "services", force: :cascade do |t|
    t.bigint "nutritionist_id", null: false
    t.bigint "location_id", null: false
    t.string "name", null: false
    t.integer "price_cents", null: false
    t.string "currency", default: "EUR", null: false
    t.integer "duration_minutes", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["location_id"], name: "index_services_on_location_id"
    t.index ["nutritionist_id", "name"], name: "index_services_on_nutritionist_id_and_name", unique: true
    t.check_constraint "duration_minutes > 0", name: "services_duration_minutes_positive"
    t.check_constraint "price_cents >= 0", name: "services_price_cents_non_negative"
  end

  add_foreign_key "services", "locations"
  add_foreign_key "services", "nutritionists"
end
