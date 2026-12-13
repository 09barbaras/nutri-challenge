# frozen_string_literal: true

require "rails_helper"

RSpec.configure do |config|
  # Folder the OpenAPI files are generated into by `bin/rails rswag:specs:swaggerize`.
  # Must match `openapi_root` in config/initializers/rswag_api.rb.
  config.openapi_root = Rails.root.join("swagger").to_s

  # Specs tagged with `type: :request` and written with rswag's DSL are added
  # to the first document below.
  config.openapi_specs = {
    "v1/swagger.yaml" => {
      openapi: "3.0.1",
      info: {
        title: "Nutritionist Appointments API",
        version: "v1"
      },
      paths: {},
      servers: [
        { url: "http://localhost:3000", description: "Local development" }
      ]
    }
  }

  config.openapi_format = :yaml
end
