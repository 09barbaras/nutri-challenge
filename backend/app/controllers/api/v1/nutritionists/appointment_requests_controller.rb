module Api
  module V1
    module Nutritionists
      # The signed-in nutritionist's requests (sign-in simulated, see
      # CurrentNutritionist): their pending requests that start in the
      # future, soonest first, 3 per page to match the mockup's carousel.
      class AppointmentRequestsController < ApplicationController
        include CurrentNutritionist
        include Pagy::Method

        PER_PAGE = 3

        # Why an answer failed, as the API reports it (checked in this order).
        ANSWER_ERRORS = {
          not_found: [ :not_found, "Not found" ],
          conflict: [ :conflict, "This request was already answered." ],
          expired: [ :unprocessable_content, "This request has expired." ],
          taken: [ :conflict, "This time was just taken." ]
        }.freeze

        def index
          requests = AppointmentRequest.where(nutritionist: current_nutritionist).upcoming_pending.includes(:patient, :service)
          pagy, page = pagy(requests, limit: PER_PAGE)
          overlapping_pending_counts = AppointmentRequest.overlapping_pending_counts(page.map(&:id))

          render json: {
            nutritionist: current_nutritionist.slice(:id, :name),
            appointment_requests: NutritionistRequestSerializer.new(page, params: { overlapping_pending_counts: }).to_h,
            meta: PaginationSerializer.new(pagy).to_h
          }
        end

        def reject
          result = AppointmentRequests::Reject.call(nutritionist: current_nutritionist, id: params[:id])
          return render_answer_error(result.error) unless result.success?

          render json: { appointment_request: NutritionistRequestSerializer.new(result.appointment_request).to_h }
        end

        def accept
          result = AppointmentRequests::Accept.call(nutritionist: current_nutritionist, id: params[:id])
          return render_answer_error(result.error) unless result.success?

          render json: {
            appointment_request: NutritionistRequestSerializer.new(result.appointment_request).to_h,
            auto_rejected_ids: result.auto_rejected_ids
          }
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
