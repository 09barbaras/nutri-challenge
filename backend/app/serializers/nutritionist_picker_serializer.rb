# One row of the impersonation picker. Expects nutritionists loaded with
# Nutritionist.with_pending_count.
class NutritionistPickerSerializer
  include Alba::Resource

  attributes :id, :name, :title, :pending_count

  # Stored as a path (/avatars/…); the controller passes request.base_url.
  attribute :avatar_url do |nutritionist|
    nutritionist.avatar_url && "#{params[:base_url]}#{nutritionist.avatar_url}"
  end
end
