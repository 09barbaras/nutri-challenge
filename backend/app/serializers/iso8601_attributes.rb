# Alba helper: times as ISO-8601 with their offset, the format the API
# exchanges (e.g. 2026-12-17T09:00:00+00:00).
#   helper Iso8601Attributes
#   iso8601_attributes :starts_at, :ends_at
module Iso8601Attributes
  def iso8601_attributes(*names)
    names.each { |name| attribute(name) { |record| record.public_send(name).iso8601 } }
  end
end
