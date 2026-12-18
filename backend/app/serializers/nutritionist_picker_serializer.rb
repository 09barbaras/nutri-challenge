# One row of the impersonation picker. Expects nutritionists loaded with
# Nutritionist.with_pending_count.
class NutritionistPickerSerializer
  include Alba::Resource

  attributes :id, :name, :title, :pending_count

  # The controller passes request.base_url (see Nutritionist#avatar_url_from).
  attribute(:avatar_url) { |nutritionist| nutritionist.avatar_url_from(params[:base_url]) }
end
