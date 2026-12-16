class ApplicationMailer < ActionMailer::Base
  default from: ENV.fetch("MAILER_FROM", "Nutri <no-reply@nutri.test>")
  layout "mailer"
end
