module AppointmentRequests
  # Emails the patient the answer to their request, once (PLAN Q-E).
  #
  # notified_at is checked before sending and stamped after, so a retry
  # after a failed send sends it, and a run after a success sends nothing.
  # No row lock: Sidekiq never runs two retries of one job at once, and a
  # lock can't stop the one duplicate left (sent, then crashed before the
  # stamp). At-least-once is the accepted trade-off.
  class NotifyPatientJob < ApplicationJob
    # Sidekiq's retries (with its backoff and /sidekiq Retries tab), not
    # Active Job's retry_on, which would catch the error and then hand it
    # to Sidekiq's own 25 retries.
    sidekiq_options retry: 5

    EMAILS = { "accepted" => :accepted, "rejected" => :rejected }.freeze

    def perform(appointment_request_id)
      request = AppointmentRequest.find_by(id: appointment_request_id)
      email = EMAILS[request&.status]
      return if email.nil? || request.notified_at?

      AppointmentRequestMailer.with(appointment_request: request).public_send(email).deliver_now
      request.update!(notified_at: Time.current)
    end
  end
end
