# The language the patient booked in, so the accepted/rejected email sent
# later matches it (F6). Existing requests were made in English. The CHECK
# lists the app's locales (config.i18n.available_locales): a new language
# needs it changed too.
class AddLocaleToAppointmentRequests < ActiveRecord::Migration[8.1]
  def change
    add_column :appointment_requests, :locale, :string, null: false, default: "en"
    add_check_constraint :appointment_requests, "locale IN ('en', 'pt')",
                         name: "appointment_requests_locale_known"
  end
end
