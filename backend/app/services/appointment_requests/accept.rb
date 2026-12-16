module AppointmentRequests
  # A nutritionist accepts one of their pending requests that hasn't started,
  # and the other pending requests that overlap it are rejected (back-to-back
  # ones stay). Their ids come back as auto_rejected_ids.
  #
  # The nutritionist is locked FOR UPDATE first, so an Accept waits for a
  # patient's Create (FOR SHARE) and the other way round; request rows are
  # locked after it, in the same order as Create, so the two can't deadlock.
  # The request is accepted only while it is still answerable, so of two
  # answers at once only one wins. The exclusion constraint is the last
  # guard: if the time overlaps an accepted request, nothing changes.
  #
  # Errors in the API's order: :not_found → :conflict → :expired (see
  # Answer) → :taken.
  class Accept < Answer
    Result = Data.define(:appointment_request, :auto_rejected_ids, :error) do
      def success? = error.nil?
    end

    def call
      return failure(:not_found) unless own_request?

      result = ActiveRecord::Base.transaction do
        @nutritionist.lock!
        raise ActiveRecord::Rollback unless accept

        success(@request.reload, @request.overlapping_answerable(@now).reject_pending(now: @now))
      end
      return failure(unanswerable_error) unless result

      # After the commit, so a rollback (or :taken) enqueues nothing.
      notify([ result.appointment_request.id, *result.auto_rejected_ids ])
      result
    rescue ActiveRecord::ExclusionViolation
      failure(:taken)
    end

    private

    def accept
      AppointmentRequest.where(id: @request).answerable(@now)
                        .update_all(status: :accepted, answered_at: @now, updated_at: @now)
                        .positive?
    end

    def success(request, auto_rejected_ids) = Result.new(appointment_request: request, auto_rejected_ids:, error: nil)

    def failure(error) = Result.new(appointment_request: nil, auto_rejected_ids: [], error:)
  end
end
