class NutritionistSerializer
  include Alba::Resource

  attributes :id, :name, :title, :license_number

  # The controller passes request.base_url (see Nutritionist#avatar_url_from).
  attribute(:avatar_url) { |nutritionist| nutritionist.avatar_url_from(params[:base_url]) }

  many :services, resource: ServiceSerializer
end
