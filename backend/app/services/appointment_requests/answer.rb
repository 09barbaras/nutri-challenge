module AppointmentRequests
  # What Accept and Reject share: a nutritionist answers one of their pending
  # requests that hasn't started. Another nutritionist's request is
  # :not_found, like a missing one, so its existence isn't revealed. When the
  # answer didn't change the request, it was no longer answerable: still
  # pending means it has started (:expired), anything else means it was
  # already answered or cancelled (:conflict).
  class Answer
    def self.call(nutritionist:, id:, now: Time.current)
      new(nutritionist, id, now).call
    end

    def initialize(nutritionist, id, now)
      @nutritionist = nutritionist
      @request = AppointmentRequest.find_by(id:)
      @now = now
    end

    private

    def own_request? = @request&.nutritionist_id == @nutritionist.id

    def unanswerable_error = @request.reload.pending? ? :expired : :conflict

    # One email per answered request. Call it only after the answer has
    # committed: the job may run at once and must see the new status.
    def notify(ids)
      ids.each { NotifyPatientJob.perform_later(it) }
    end
  end
end
