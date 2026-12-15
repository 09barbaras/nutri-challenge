# The patient's earlier pending request, cancelled because a new one replaced it.
class ReplacedRequestSerializer
  include Alba::Resource

  attributes :nutritionist_id

  attribute(:nutritionist_name) { |request| request.nutritionist.name }
  attribute(:starts_at) { |request| request.starts_at.iso8601 }
end
