module AppointmentRequests
  # A patient asks for an appointment: find or create them by email
  # (updating their name), check the slot rules and insert a pending request.
  # A patient has one pending request at most: an earlier one is cancelled
  # (without an email) and, if its time hasn't passed, returned as
  # `replaced`. A time that overlaps an accepted request of the nutritionist
  # is refused.
  # Errors are keyed by field (patient ones as "patient.name") so the form can
  # show them inline.
  class Create
    Result = Data.define(:appointment_request, :replaced, :errors) do
      def success? = errors.empty?
    end

    # patient: { name:, email: } as the user typed them.
    # locale: the patient's language, kept for their emails; by default the
    # request's (Accept-Language, see RequestLocale).
    def self.call(service_id:, starts_at:, patient:, now: Time.current, locale: I18n.locale)
      new(service_id, starts_at, patient.to_h, now, locale).call
    end

    def initialize(service_id, starts_at, patient_attributes, now, locale)
      @service = Service.find_by(id: service_id)
      @locale = locale.to_s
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
        # Patients share this lock, so they don't wait for each other; an Accept
        # (FOR UPDATE) waits for them and they wait for it. Taken before the
        # old pending request is touched, so it can't deadlock with Accept.
        @service.nutritionist.lock!("FOR SHARE")
        if taken?(starts_at, ends_at)
          @errors[:starts_at] << I18n.t(:no_longer_available, scope: "appointment_requests.errors")
          raise ActiveRecord::Rollback
        end

        replaced = cancel_pending(patient)
        request = AppointmentRequest.create!(
          patient:, service: @service, nutritionist: @service.nutritionist, starts_at:, ends_at:, locale: @locale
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

    # Overlaps an accepted request of this nutritionist.
    def taken?(starts_at, ends_at)
      AppointmentRequest.accepted
                        .where(nutritionist_id: @service.nutritionist_id)
                        .overlapping(starts_at, ends_at)
                        .exists?
    end

    # Any pending request is cancelled (one pending per patient), but one
    # whose time has passed is no longer a booking, so it isn't "replaced".
    def cancel_pending(patient)
      pending = patient.appointment_requests.pending.lock.first
      return if pending.nil?

      pending.cancelled!
      pending if pending.starts_at.after?(@now)
    end

    # An ISO-8601 string from the API, or a time from Ruby callers. Anything
    # else JSON can send (a number, true, an array, an object) is invalid.
    def parse_starts_at
      return if @starts_at_input.blank?

      case @starts_at_input
      when String then parse_iso8601(@starts_at_input)
      when Time, ActiveSupport::TimeWithZone then @starts_at_input.in_time_zone
      else raise ArgumentError
      end
    rescue ArgumentError
      @errors[:starts_at] << I18n.t("errors.messages.invalid")
      nil
    end

    # Time.zone.iso8601 doesn't check the date exists: it would roll
    # 2027-02-29 over to 1 March and book a day the patient never picked.
    def parse_iso8601(string)
      parts = Date._iso8601(string)
      raise ArgumentError if parts.key?(:mday) && !Date.valid_date?(parts[:year], parts[:mon], parts[:mday])

      Time.zone.iso8601(string)
    end

    def check_service
      @errors[:service_id] << I18n.t(:service_missing, scope: "appointment_requests.errors") if @service.nil?
    end

    # "Email has already been taken" is skipped: another submit with this
    # email may save the patient after find_patient looked. lock_patient
    # waits for it and reuses that patient instead.
    def check_patient(patient)
      return if patient.valid?

      patient.errors.each do |error|
        next if error.type == :taken

        @errors[:"patient.#{error.attribute}"] << error.message
      end
    end

    def check_slot(starts_at)
      if starts_at.nil?
        @errors[:starts_at] << I18n.t("errors.messages.blank") if @starts_at_input.blank?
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
