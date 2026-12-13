# Swagger UI at /api-docs (development only: the rswag-ui gem is only in the
# Gemfile's development group).
return unless defined?(Rswag::Ui)

Rswag::Ui.configure do |c|
  c.openapi_endpoint "/api-docs/v1/swagger.yaml", "Nutritionist Appointments API v1"
end
