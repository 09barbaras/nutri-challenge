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
      components: {
        securitySchemes: {
          # Stands in for sign-in (CurrentNutritionist): the picked nutritionist's id.
          nutritionist: {
            type: :apiKey,
            in: :header,
            name: "X-Nutritionist-Id",
            description: "The nutritionist to act as (no real sign-in; pick one at /nutritionists)."
          }
        },
        parameters: {
          # RequestLocale: the language of the response's messages (F6).
          accept_language: {
            name: "Accept-Language",
            in: :header,
            required: false,
            schema: { type: :string, example: "pt" },
            description: "Language of the messages (errors, the current location's name): en or pt. " \
                         "A full browser header works too (pt-PT, en;q=0.8): the first language listed " \
                         "that the API speaks wins; anything else means en."
          }
        },
        schemas: {
          # The meta of every paginated list (PaginationSerializer).
          pagination: {
            type: :object,
            properties: {
              page: { type: :integer },
              pages: { type: :integer },
              count: { type: :integer },
              series: {
                type: :array,
                description: 'Up to 7 slots: page numbers, "gap", and the current page as {"current": n}.',
                items: {
                  oneOf: [
                    { type: :integer },
                    { type: :string, enum: [ "gap" ] },
                    {
                      type: :object,
                      properties: { current: { type: :integer } },
                      required: [ "current" ]
                    }
                  ]
                }
              }
            },
            required: %w[page pages count series]
          },
          # Where a search measures distances from (OriginSerializer).
          origin: {
            type: :object,
            properties: {
              query: { type: :string, nullable: true, description: "The location as typed, trimmed; null when blank." },
              name: { type: :string, description: "The place used: the one found, or Braga." },
              fallback: { type: :boolean, description: "True only when a typed location wasn't found (Braga used)." }
            },
            required: %w[query name fallback]
          },
          # A request on the nutritionist's requests page (NutritionistRequestSerializer).
          nutritionist_request: {
            type: :object,
            properties: {
              id: { type: :integer },
              starts_at: { type: :string, format: "date-time" },
              ends_at: { type: :string, format: "date-time" },
              patient: {
                type: :object,
                properties: { name: { type: :string }, email: { type: :string } },
                required: %w[name email]
              },
              service: {
                type: :object,
                properties: { id: { type: :integer }, name: { type: :string } },
                required: %w[id name]
              },
              overlapping_pending_count: {
                type: :integer,
                description: "List only: how many pending requests accepting this one would reject."
              }
            },
            required: %w[id starts_at ends_at patient service]
          },
          # A failure with one message to show as is.
          error: {
            type: :object,
            properties: { error: { type: :string } },
            required: [ "error" ]
          }
        }
      },
      servers: [
        { url: "http://localhost:3000", description: "Local development" }
      ]
    }
  }

  config.openapi_format = :yaml
end
