# Tells the patient how the nutritionist answered their request. Sent by
# NotifyPatientJob; auto-rejected requests get the same #rejected email.
class AppointmentRequestMailer < ApplicationMailer
  helper AppointmentRequestMailerHelper

  before_action do
    @appointment_request = params.fetch(:appointment_request)
    @patient = @appointment_request.patient
    @nutritionist = @appointment_request.nutritionist
    @service = @appointment_request.service
    @location = @service.location
  end

  def accepted
    mail to: @patient.email,
      subject: "Your appointment with Dr. #{@nutritionist.name} is confirmed"
  end

  def rejected
    @rebook_url = Rails.configuration.x.frontend_origin
    mail to: @patient.email,
      subject: "Your appointment request with Dr. #{@nutritionist.name} was declined"
  end
end
