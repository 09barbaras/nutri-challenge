module Api
  module V1
    module Nutritionists
      # The nutritionist's requests page (impersonated, no auth): their
      # pending requests that start in the future, soonest first, 3 per
      # page to match the mockup's carousel.
      class AppointmentRequestsController < ApplicationController
        include Pagy::Method

        PER_PAGE = 3

        # Why an answer failed, as the API reports it (checked in this order).
        ANSWER_ERRORS = {
          not_found: [ :not_found, "Not found" ],
          conflict: [ :conflict, "This request was already answered." ],
          expired: [ :unprocessable_content, "This request has expired." ]
        }.freeze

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

        def reject
          nutritionist = Nutritionist.find(params[:nutritionist_id])
          result = AppointmentRequests::Reject.call(nutritionist:, id: params[:id])
          return render_answer_error(result.error) unless result.success?

          render json: { appointment_request: NutritionistRequestSerializer.new(result.appointment_request).to_h }
        end

        private

        def render_answer_error(error)
          status, message = ANSWER_ERRORS.fetch(error)
          render json: { error: message }, status:
        end
      end
    end
  end
end
