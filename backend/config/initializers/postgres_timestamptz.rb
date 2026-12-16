# New datetime columns (t.timestamps, t.datetime) are timestamptz, like
# the appointment times, so every timestamp carries its zone.
ActiveSupport.on_load(:active_record_postgresqladapter) do
  self.datetime_type = :timestamptz
end
