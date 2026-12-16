# Dates and times for patient emails, in the app's zone (Europe/Lisbon).
module AppointmentRequestMailerHelper
  # "Monday, 21st December 2026"
  def appointment_date(time)
    time = time.in_time_zone
    "#{time.strftime('%A')}, #{time.day.ordinalize} #{time.strftime('%B %Y')}"
  end

  # "9:30 am – 10:30 am"
  def appointment_times(starts_at, ends_at)
    "#{clock(starts_at)} – #{clock(ends_at)}"
  end

  private

  def clock(time)
    time.in_time_zone.strftime("%-l:%M %P")
  end
end
