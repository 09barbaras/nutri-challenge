# Stands in for authentication, which the brief leaves out. The nutritionist
# picked on the impersonation page (/nutritionists) is sent as the
# X-Nutritionist-Id header, the way a session token would be, so routes
# don't carry a nutritionist id. Missing or unknown → 401.
module CurrentNutritionist
  extend ActiveSupport::Concern

  HEADER = "X-Nutritionist-Id".freeze

  included do
    before_action :require_current_nutritionist
  end

  private

  attr_reader :current_nutritionist

  def require_current_nutritionist
    @current_nutritionist = Nutritionist.find_by(id: request.headers[HEADER])
    render json: { error: "Pick a nutritionist first" }, status: :unauthorized unless current_nutritionist
  end
end
