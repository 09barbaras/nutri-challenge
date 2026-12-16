module AppointmentRequests
  # What Accept and Reject share: a nutritionist answers one of their pending
  # requests that hasn't started. Another nutritionist's request is
  # :not_found, like a missing one, so its existence isn't revealed. When the
  # answer didn't change the request, it was no longer answerable: still
  # pending means it has started (:expired), anything else means it was
  # already answered or cancelled (:conflict).
  class Answer
    # What Accept and Reject return. auto_rejected_ids is only filled by
    # Accept (the overlapping requests it rejected); Reject leaves it empty.
    Result = Data.define(:appointment_request, :auto_rejected_ids, :error) do
      def success? = error.nil?
    end

    def self.call(nutritionist:, id:, now: Time.current)
      new(nutritionist, id, now).call
    end

    def initialize(nutritionist, id, now)
      @nutritionist = nutritionist
      @request = AppointmentRequest.find_by(id:)
      @now = now
    end

    private

    def success(request, auto_rejected_ids: []) = Result.new(appointment_request: request, auto_rejected_ids:, error: nil)

    def failure(error) = Result.new(appointment_request: nil, auto_rejected_ids: [], error:)

    def own_request? = @request&.nutritionist_id == @nutritionist.id

    def unanswerable_error = @request.reload.pending? ? :expired : :conflict

    # One email per answered request. Call it only after the answer has
    # committed: the job may run at once and must see the new status.
    # The answer is already saved, so a request whose job can't be queued
    # (Redis down) is logged and skipped: the nutritionist still gets their
    # answer, and the other patients still get theirs.
    # Known limit: "after the commit" means this service's own transaction.
    # If a caller ever wraps Accept or Reject in an outer transaction (none
    # does today), the jobs are still enqueued before that one commits, and
    # its rollback would leave emails for answers that never happened.
    def notify(ids)
      ids.each do |id|
        NotifyPatientJob.perform_later(id)
      rescue StandardError => e
        Rails.logger.error("NotifyPatientJob not queued for request #{id}: #{e.class}: #{e.message}")
      end
    end
  end
end
