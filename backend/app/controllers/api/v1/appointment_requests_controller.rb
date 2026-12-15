module Api
  module V1
    class AppointmentRequestsController < ApplicationController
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
    end
  end
end
