module Api
  module V1
    module Nutritionists
      # The nutritionist's requests page (impersonated, no auth): their
      # pending requests that start in the future, soonest first, 3 per
      # page to match the mockup's carousel.
      class AppointmentRequestsController < ApplicationController
        include Pagy::Method

        PER_PAGE = 3

        def index
          nutritionist = Nutritionist.find(params[:nutritionist_id])
          requests = AppointmentRequest.where(nutritionist:).upcoming_pending.includes(:patient, :service)
          pagy, page = pagy(requests, limit: PER_PAGE)

          render json: {
            nutritionist: nutritionist.slice(:id, :name),
            appointment_requests: NutritionistRequestSerializer.new(page).to_h,
            meta: PaginationSerializer.new(pagy).to_h
          }
        end
      end
    end
  end
end
