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

        # Why an answer failed: its status and message key under
        # appointment_requests.errors (checked in this order).
        # i18n-tasks-use t("appointment_requests.errors.not_found")
        # i18n-tasks-use t("appointment_requests.errors.already_answered")
        # i18n-tasks-use t("appointment_requests.errors.expired")
        # i18n-tasks-use t("appointment_requests.errors.just_taken")
        ANSWER_ERRORS = {
          not_found: [ :not_found, :not_found ],
          conflict: [ :conflict, :already_answered ],
          expired: [ :unprocessable_content, :expired ],
          taken: [ :conflict, :just_taken ]
        }.freeze

        def index
          requests = AppointmentRequest.where(nutritionist: current_nutritionist).upcoming_pending.includes(:patient, :service)
          pagy, page = pagy(requests, limit: PER_PAGE)
          overlapping_pending_counts = AppointmentRequest.overlapping_pending_counts(page)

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
          status, key = ANSWER_ERRORS.fetch(error)
          render json: { error: I18n.t(key, scope: "appointment_requests.errors") }, status:
        end
      end
    end
  end
end
