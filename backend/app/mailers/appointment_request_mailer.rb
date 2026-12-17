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

  # In the language the patient booked in (F6). The email is rendered
  # inside the action, so subject and body follow it; the job's own locale
  # is put back afterwards.
  around_action { |_mailer, action| I18n.with_locale(@appointment_request.locale, &action) }

  # i18n-tasks-use t("appointment_request_mailer.accepted.subject")
  def accepted
    mail to: @patient.email, subject: default_i18n_subject(name: @nutritionist.name)
  end

  # i18n-tasks-use t("appointment_request_mailer.rejected.subject")
  def rejected
    @rebook_url = Rails.configuration.x.frontend_origin
    mail to: @patient.email, subject: default_i18n_subject(name: @nutritionist.name)
  end
end
