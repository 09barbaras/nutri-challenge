class AddNameSearchIndexes < ActiveRecord::Migration[8.1]
  def up
    enable_extension "pg_trgm"
    enable_extension "unaccent"

    # unaccent() is only STABLE, and index expressions need IMMUTABLE.
    # Naming the dictionary pins the lookup, which makes this safe.
    execute <<~SQL
      CREATE FUNCTION immutable_unaccent(text) RETURNS text
        LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
        RETURN public.unaccent('public.unaccent'::regdictionary, $1);
    SQL

    add_index :nutritionists, "immutable_unaccent(name) gin_trgm_ops",
              using: :gin, name: "index_nutritionists_on_unaccent_name_trgm"
    add_index :services, "immutable_unaccent(name) gin_trgm_ops",
              using: :gin, name: "index_services_on_unaccent_name_trgm"
  end

  def down
    remove_index :services, name: "index_services_on_unaccent_name_trgm"
    remove_index :nutritionists, name: "index_nutritionists_on_unaccent_name_trgm"
    execute "DROP FUNCTION immutable_unaccent(text);"
    disable_extension "unaccent"
    disable_extension "pg_trgm"
  end
end
