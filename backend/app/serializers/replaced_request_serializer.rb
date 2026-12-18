# The patient's earlier pending request, cancelled because a new one replaced it.
class ReplacedRequestSerializer
  include Alba::Resource
  helper Iso8601Attributes

  attributes :nutritionist_id

  attribute(:nutritionist_name) { |request| request.nutritionist.name }
  iso8601_attributes :starts_at
end
