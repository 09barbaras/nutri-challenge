class NutritionistSerializer
  include Alba::Resource

  attributes :id, :name, :title, :license_number

  # Stored as a path (/avatars/…); the controller passes request.base_url
  # so the client gets a full URL wherever the API is served from.
  attribute :avatar_url do |nutritionist|
    nutritionist.avatar_url && "#{params[:base_url]}#{nutritionist.avatar_url}"
  end

  many :services, resource: ServiceSerializer
end
