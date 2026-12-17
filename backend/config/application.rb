require_relative "boot"

require "rails"
# Pick the frameworks you want:
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
# require "active_storage/engine"
require "action_controller/railtie"
require "action_mailer/railtie"
# require "action_mailbox/engine"
# require "action_text/engine"
require "action_view/railtie"
# require "action_cable/engine"
# require "rails/test_unit/railtie"

# Require the gems listed in Gemfile, including any gems
# you've limited to :test, :development, or :production.
Bundler.require(*Rails.groups)

module Backend
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 8.1

    # Please, add to the `ignore` list any other `lib` subdirectories that do
    # not contain `.rb` files, or that should not be reloaded or eager loaded.
    # Common ones are `templates`, `generators`, or `middleware`, for example.
    config.autoload_lib(ignore: %w[assets tasks])

    # Configuration for the application, engines, and railties goes here.
    #
    # These settings can be overridden in specific environments using the files
    # in config/environments, which are processed later.
    #
    # Appointment slots are Lisbon wall-clock times (PLAN §1).
    config.time_zone = "Europe/Lisbon"

    # The app speaks English and Portuguese; anything else falls back to English (F6).
    config.i18n.available_locales = %i[en pt]
    config.i18n.default_locale = :en
    # config.eager_load_paths << Rails.root.join("extras")

    # Only loads a smaller set of middleware suitable for API only apps.
    # Middleware like session, flash, cookies can be added back manually.
    # Skip views, helpers and assets when generating a new resource.
    config.api_only = true

    # schema.rb can't hold SQL functions (immutable_unaccent), so dump SQL.
    config.active_record.schema_format = :sql

    # Jobs run on Sidekiq (Redis at REDIS_URL); test.rb overrides this.
    config.active_job.queue_adapter = :sidekiq

    # The React app's origin: CORS allows it and patient emails link to it.
    config.x.frontend_origin = ENV.fetch("FRONTEND_ORIGIN", "http://localhost:5173")
  end
end
