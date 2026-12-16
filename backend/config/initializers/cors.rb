# Be sure to restart your server when you modify this file.

# Lets the React app (a different origin: its own host/port) read API
# responses in the browser. Only /api/* is opened up, and only to
# config.x.frontend_origin (FRONTEND_ORIGIN). Read more: https://github.com/cyu/rack-cors
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins Rails.configuration.x.frontend_origin

    resource "/api/*",
      headers: :any,
      methods: %i[get post patch options head]
  end
end
