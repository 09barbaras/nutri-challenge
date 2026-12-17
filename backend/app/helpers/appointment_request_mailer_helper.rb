# Dates and times for patient emails, in the app's zone (Europe/Lisbon) and
# the email's language (see AppointmentRequestMailer).
module AppointmentRequestMailerHelper
  # "Monday, 21st December 2026" / "segunda-feira, 21 de dezembro de 2026"
  def appointment_date(time)
    time = time.in_time_zone
    I18n.t("appointment_request_mailer.date",
           weekday: I18n.l(time, format: "%A"), day: day_of_month(time.day),
           month: I18n.l(time, format: "%B"), year: time.year)
  end

  # "9:30 am – 10:30 am" / "09:30 – 10:30"
  def appointment_times(starts_at, ends_at)
    "#{clock(starts_at)} – #{clock(ends_at)}"
  end

  private

  # Ordinal in English (21st); Portuguese writes the plain number. Rails'
  # ordinalize has no Portuguese rule, so it can't decide this itself.
  def day_of_month(day)
    I18n.locale == :en ? day.ordinalize : day.to_s
  end

  # i18n-tasks-use t("time.formats.appointment_time")
  def clock(time)
    I18n.l(time.in_time_zone, format: :appointment_time)
  end
end
