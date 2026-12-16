module AppointmentRequests
  # A nutritionist rejects one of their pending requests that hasn't started.
  # The rejection itself is AppointmentRequest.reject_pending, which only
  # wins while the request is still pending, so of two answers at once only
  # one succeeds. Errors in the API's order: :not_found → :conflict (already
  # answered or cancelled) → :expired (see Answer).
  class Reject < Answer
    def call
      return failure(:not_found) unless own_request?
      # reject_pending commits its own transaction before returning.
      rejected_ids = AppointmentRequest.where(id: @request).reject_pending(now: @now)
      return failure(unanswerable_error) if rejected_ids.empty?

      notify(rejected_ids)
      success(@request.reload)
    end
  end
end
