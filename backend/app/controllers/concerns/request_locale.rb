# Answers in the language the client asks for in Accept-Language: the first
# listed language the app speaks ("pt-PT, en;q=0.8" → pt), else English.
# Browsers list languages in preference order, so q weights are not read.
# with_locale puts the locale back after the action.
module RequestLocale
  private

  # Wraps the whole action, rescue_from handlers included: an around_action
  # would have put the locale back before a handler renders its message.
  def process_action(*)
    I18n.with_locale(requested_locale) { super }
  end

  # The primary tag of each listed language: "fr-FR, pt;q=0.9" → fr, pt.
  # Anything malformed simply has no tag, so it can't raise.
  def requested_locale
    codes = request.headers["Accept-Language"].to_s.scan(/(?:\A|,)\s*([a-z]+)/i).flatten.map(&:downcase)
    available = I18n.available_locales.map(&:to_s)
    codes.find { |code| available.include?(code) } || I18n.default_locale
  end
end
