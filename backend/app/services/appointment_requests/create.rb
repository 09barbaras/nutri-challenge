module AppointmentRequests
  # A guest asks for an appointment: find or create the patient by email
  # (updating their name), check the slot rules and insert a pending request.
  # A patient has one pending request at most: an earlier one is cancelled
  # (without an email) and returned as `replaced`. A time that overlaps an
  # accepted request of the nutritionist is refused.
  # Errors are keyed by field (patient ones as "patient.name") so the form can
  # show them inline.
  class Create
    Result = Data.define(:appointment_request, :replaced, :errors) do
      def success? = errors.empty?
    end

    # patient: { name:, email: } as the guest typed them.
    def self.call(service_id:, starts_at:, patient:, now: Time.current)
      new(service_id, starts_at, patient.to_h, now).call
    end

    def initialize(service_id, starts_at, patient_attributes, now)
      @service = Service.find_by(id: service_id)
      @patient_attributes = patient_attributes.to_h.symbolize_keys
      @starts_at_input = starts_at
      @now = now
      @errors = Hash.new { |hash, field| hash[field] = [] }
    end

    def call
      patient = find_patient
      starts_at = parse_starts_at
      check_service
      check_patient(patient)
      check_slot(starts_at)
      return failure if @errors.any?

      ends_at = starts_at + @service.duration_minutes.minutes
      ActiveRecord::Base.transaction do
        patient = lock_patient(patient.email, patient.name)
        # Guests share this lock, so they don't wait for each other; an Accept
        # (FOR UPDATE) waits for them and they wait for it. Taken before the
        # old pending request is touched, so it can't deadlock with Accept.
        @service.nutritionist.lock!("FOR SHARE")
        if taken?(starts_at, ends_at)
          @errors[:starts_at] << "This time is no longer available. Please pick another."
          raise ActiveRecord::Rollback
        end

        replaced = cancel_pending(patient)
        request = AppointmentRequest.create!(
          patient:, service: @service, nutritionist: @service.nutritionist, starts_at:, ends_at:
        )
        Result.new(appointment_request: request, replaced:, errors: {})
      end || failure
    end

    private

    def find_patient
      Patient.find_or_initialize_by(email: @patient_attributes[:email])
             .tap { |patient| patient.name = @patient_attributes[:name] }
    end

    # Two submits with the same (normalised) email run one after the other:
    # the advisory lock, released at commit or rollback, makes the second
    # wait, then it finds the patient the first one saved.
    def lock_patient(email, name)
      Patient.connection.execute(
        Patient.sanitize_sql([ "SELECT pg_advisory_xact_lock(hashtext(?))", email ])
      )
      Patient.find_or_initialize_by(email:).tap { |patient| patient.update!(name:) }
    end

    # Overlaps an accepted request of this nutritionist; ranges are half-open,
    # so back-to-back appointments don't overlap.
    def taken?(starts_at, ends_at)
      AppointmentRequest.accepted
                        .where(nutritionist_id: @service.nutritionist_id)
                        .where("starts_at < ? AND ends_at > ?", ends_at, starts_at)
                        .exists?
    end

    def cancel_pending(patient)
      patient.appointment_requests.pending.lock.first&.tap(&:cancelled!)
    end

    def parse_starts_at
      return if @starts_at_input.blank?

      @starts_at_input.is_a?(String) ? Time.zone.iso8601(@starts_at_input) : @starts_at_input.in_time_zone
    rescue ArgumentError
      @errors[:starts_at] << "is invalid"
      nil
    end

    def check_service
      @errors[:service_id] << "does not exist" if @service.nil?
    end

    def check_patient(patient)
      return if patient.valid?

      patient.errors.each { |error| @errors[:"patient.#{error.attribute}"] << error.message }
    end

    def check_slot(starts_at)
      if starts_at.nil?
        @errors[:starts_at] << "can't be blank" if @starts_at_input.blank?
      elsif @service
        error = SlotRules.error_for(starts_at, duration_minutes: @service.duration_minutes, now: @now)
        @errors[:starts_at] << error if error
      end
    end

    def failure
      Result.new(appointment_request: nil, replaced: nil, errors: @errors.to_h)
    end
  end
end
