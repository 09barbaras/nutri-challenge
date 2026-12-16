# Rails' created_at/updated_at were "timestamp without time zone" (UTC by
# convention). Make them timestamptz like every other time in the schema;
# the stored values are UTC, so convert them as UTC.
class ChangeTimestampsToTimestamptz < ActiveRecord::Migration[8.1]
  TABLES = %i[appointment_requests ar_internal_metadata locations nutritionists patients services].freeze
  COLUMNS = %i[created_at updated_at].freeze

  def up
    each_column do |table, column|
      change_column table, column, :timestamptz, null: false, using: "#{column} AT TIME ZONE 'UTC'"
    end
  end

  def down
    each_column do |table, column|
      change_column table, column, :timestamp, null: false, using: "#{column} AT TIME ZONE 'UTC'"
    end
  end

  private

  def each_column
    TABLES.product(COLUMNS).each { |table, column| yield table, column }
  end
end
