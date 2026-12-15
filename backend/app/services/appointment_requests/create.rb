module AppointmentRequests
  # A guest asks for an appointment: find or create the patient by email
  # (updating their name), check the slot rules and insert a pending request.
  # A patient has one pending request at most: an earlier one is cancelled
  # (without an email) and returned as `replaced`.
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

      ActiveRecord::Base.transaction do
        patient = lock_patient(patient.email, patient.name)
        replaced = cancel_pending(patient)
        request = AppointmentRequest.create!(
          patient:, service: @service, nutritionist: @service.nutritionist,
          starts_at:, ends_at: starts_at + @service.duration_minutes.minutes
        )
        Result.new(appointment_request: request, replaced:, errors: {})
      end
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
