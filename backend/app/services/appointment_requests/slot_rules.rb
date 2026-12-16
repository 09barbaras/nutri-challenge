module AppointmentRequests
  # The time grid a patient picks from: weekdays, 30-minute steps from 09:00,
  # ending by 19:00, from now up to 6 months ahead (Lisbon time).
  # The frontend shows the same grid; this is the API's copy of the rules.
  class SlotRules
    STEP_MINUTES = 30
    OPENS_AT_HOUR = 9
    CLOSES_AT_HOUR = 19
    MAX_MONTHS_AHEAD = 6

    # Returns the first broken rule as a message for starts_at, or nil.
    def self.error_for(starts_at, duration_minutes:, now: Time.current)
      new(starts_at.in_time_zone, duration_minutes, now.in_time_zone).error
    end

    def initialize(starts_at, duration_minutes, now)
      @starts_at = starts_at
      @ends_at = starts_at + duration_minutes.minutes
      @now = now
    end

    def error
      if @starts_at <= @now
        "must be in the future"
      elsif @starts_at.on_weekend?
        "must be on a weekday"
      elsif !on_grid?
        "must start on the hour or half hour"
      elsif @starts_at < day_at(OPENS_AT_HOUR)
        "must start at 09:00 or later"
      elsif @ends_at > day_at(CLOSES_AT_HOUR)
        "must end by 19:00"
      elsif @starts_at.to_date > @now.to_date + MAX_MONTHS_AHEAD.months
        "must be within #{MAX_MONTHS_AHEAD} months"
      end
    end

    private

    def on_grid?
      (@starts_at.min % STEP_MINUTES).zero? && @starts_at.sec.zero? && @starts_at.usec.zero?
    end

    def day_at(hour)
      @starts_at.change(hour:)
    end
  end
end
