module AppointmentRequests
  # A nutritionist rejects one of their pending requests that hasn't started.
  # The rejection itself is AppointmentRequest.reject_pending, which only
  # wins while the request is still pending, so of two answers at once only
  # one succeeds. A nutritionist can only answer their own requests: another
  # nutritionist's is :not_found, like a missing one, so its existence isn't
  # revealed. Errors in the API's order: :not_found → :conflict (already
  # answered or cancelled) → :expired.
  class Reject
    Result = Data.define(:appointment_request, :error) do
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

    def call
      return failure(:not_found) unless @request&.nutritionist_id == @nutritionist.id
      return success(@request.reload) if AppointmentRequest.where(id: @request).reject_pending(now: @now).any?

      failure(@request.reload.pending? ? :expired : :conflict)
    end

    private

    def success(request) = Result.new(appointment_request: request, error: nil)

    def failure(error) = Result.new(appointment_request: nil, error:)
  end
end
