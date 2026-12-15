class ApplicationController < ActionController::API
  # A record looked up from the URL (e.g. an unknown nutritionist) is a
  # plain 404, not a 500.
  rescue_from ActiveRecord::RecordNotFound do
    render json: { error: "Not found" }, status: :not_found
  end
end
