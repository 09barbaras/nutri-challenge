module Api
  module V1
    class AppointmentRequestsController < ApplicationController
      PENDING_INDEX = "index_appointment_requests_one_pending_per_patient".freeze

      # Safety net: Create serialises same-email submits, so the one-pending
      # index should never fire. Anything else is still a 500.
      rescue_from ActiveRecord::RecordNotUnique do |error|
        raise error unless constraint_name(error) == PENDING_INDEX

        render json: { error: I18n.t(:sent_at_the_same_time, scope: "appointment_requests.errors") },
               status: :conflict
      end

      def create
        result = AppointmentRequests::Create.call(
          service_id: params[:service_id],
          starts_at: params[:starts_at],
          patient: params.permit(patient: %i[name email])[:patient].to_h
        )

        if result.success?
          render json: {
            appointment_request: AppointmentRequestSerializer.new(result.appointment_request).to_h,
            replaced: result.replaced && ReplacedRequestSerializer.new(result.replaced).to_h
          }, status: :created
        else
          render json: { errors: result.errors }, status: :unprocessable_content
        end
      end

      private

      # The index Postgres names in the error, not a match on its message.
      def constraint_name(error)
        error.cause.try(:result)&.error_field(PG::Result::PG_DIAG_CONSTRAINT_NAME)
      end
    end
  end
end
