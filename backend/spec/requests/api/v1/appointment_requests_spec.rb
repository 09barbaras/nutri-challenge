require "swagger_helper"

RSpec.describe "Appointment requests", type: :request do
  # Tuesday 15 December 2026, 10:00 in Lisbon.
  before { travel_to Time.zone.local(2026, 12, 15, 10, 0) }

  let(:service) { create(:service, duration_minutes: 60) }

  path "/api/v1/appointment_requests" do
    post "Requests an appointment" do
      tags "Appointment requests"
      consumes "application/json"
      produces "application/json"
      description "A patient asks for an appointment. They are found or created by email " \
                  "(stored lowercased; the name is updated to the one sent). `starts_at` must be on " \
                  "the grid, in Lisbon time: a weekday, on the hour or half hour, from 09:00, " \
                  "ending by 19:00 (start + the service's duration), in the future and at most " \
                  "6 months ahead. A patient has one pending request at most: an earlier pending " \
                  "request is cancelled (no email is sent) and returned as `replaced`. A time that " \
                  "overlaps an accepted request of the nutritionist is refused (back-to-back is fine)."
      parameter "$ref" => "#/components/parameters/accept_language"
      parameter name: :body, in: :body, schema: {
        type: :object,
        properties: {
          service_id: { type: :integer },
          starts_at: { type: :string, format: "date-time", example: "2026-12-16T10:30:00+00:00" },
          patient: {
            type: :object,
            properties: {
              name: { type: :string, maxLength: 100 },
              email: { type: :string, format: :email }
            },
            required: %w[name email]
          }
        },
        required: %w[service_id starts_at patient]
      }

      response "201", "Request created as pending" do
        schema type: :object,
               properties: {
                 appointment_request: {
                   type: :object,
                   properties: {
                     id: { type: :integer },
                     status: { type: :string, enum: %w[pending accepted rejected cancelled] },
                     starts_at: { type: :string, format: "date-time" },
                     ends_at: { type: :string, format: "date-time" },
                     service_id: { type: :integer },
                     nutritionist_id: { type: :integer },
                     patient: {
                       type: :object,
                       properties: { name: { type: :string }, email: { type: :string } },
                       required: %w[name email]
                     }
                   },
                   required: %w[id status starts_at ends_at service_id nutritionist_id patient]
                 },
                 replaced: {
                   type: :object,
                   nullable: true,
                   description: "The patient's earlier pending request, now cancelled; null if there was none.",
                   properties: {
                     nutritionist_id: { type: :integer },
                     nutritionist_name: { type: :string },
                     starts_at: { type: :string, format: "date-time" }
                   },
                   required: %w[nutritionist_id nutritionist_name starts_at]
                 }
               },
               required: %w[appointment_request replaced]

        let(:body) do
          { service_id: service.id, starts_at: "2026-12-16T10:30:00+00:00",
            patient: { name: "Ana Silva", email: "Ana@Example.com" } }
        end

        context "when the patient has no pending request" do
          run_test! do
            request = response.parsed_body["appointment_request"]

            expect(request).to include(
              "status" => "pending",
              "starts_at" => "2026-12-16T10:30:00+00:00",
              "ends_at" => "2026-12-16T11:30:00+00:00",
              "nutritionist_id" => service.nutritionist_id,
              "patient" => { "name" => "Ana Silva", "email" => "ana@example.com" }
            )
            expect(AppointmentRequest.count).to eq(1)
            expect(AppointmentRequest.last.locale).to eq("en")
            expect(response.parsed_body["replaced"]).to be_nil
          end
        end

        context "when the patient asks in Portuguese" do
          let(:"Accept-Language") { "pt" }

          run_test! do
            expect(AppointmentRequest.last.locale).to eq("pt")
          end
        end

        context "when the patient has a pending request" do
          let(:other_nutritionist) { create(:nutritionist, name: "Rui Almeida") }
          let!(:old_request) do
            create(:appointment_request,
                   patient: create(:patient, email: "ana@example.com"),
                   service: create(:service, nutritionist: other_nutritionist),
                   starts_at: Time.zone.local(2026, 12, 17, 9, 0),
                   ends_at: Time.zone.local(2026, 12, 17, 9, 45))
          end

          run_test! do
            expect(response.parsed_body["replaced"]).to eq(
              "nutritionist_id" => other_nutritionist.id,
              "nutritionist_name" => "Rui Almeida",
              "starts_at" => "2026-12-17T09:00:00+00:00"
            )
            expect(old_request.reload).to be_cancelled
          end
        end
      end

      response "422", "Invalid fields, with messages per field" do
        schema type: :object,
               properties: {
                 errors: {
                   type: :object,
                   description: "Field → messages. Fields: service_id, starts_at, patient.name, patient.email.",
                   additionalProperties: { type: :array, items: { type: :string } }
                 }
               },
               required: [ "errors" ]

        let(:body) do
          { service_id: service.id, starts_at: "2026-12-19T10:00:00+00:00",
            patient: { name: "", email: "ana@example.com" } }
        end

        context "when the patient has no pending request" do
          run_test! do
            expect(response.parsed_body["errors"]).to eq(
              "patient.name" => [ "can't be blank" ],
              "starts_at" => [ "must be on a weekday" ]
            )
            expect(AppointmentRequest.count).to eq(0)
          end
        end

        context "when the patient has a pending request" do
          let!(:old_request) { create(:appointment_request, patient: create(:patient, email: "ana@example.com")) }

          run_test! do
            expect(old_request.reload).to be_pending
          end
        end
      end

      response "422", "Time overlaps an accepted request" do
        let!(:accepted) do
          create(:appointment_request, status: :accepted,
                                       service: create(:service, name: "First consultation",
                                                                 nutritionist: service.nutritionist),
                                       starts_at: Time.zone.local(2026, 12, 16, 10, 0),
                                       ends_at: Time.zone.local(2026, 12, 16, 11, 0))
        end
        let(:body) do
          { service_id: service.id, starts_at: "2026-12-16T10:30:00+00:00",
            patient: { name: "Ana Silva", email: "ana@example.com" } }
        end

        run_test! do
          expect(response.parsed_body["errors"])
            .to eq("starts_at" => [ "This time is no longer available. Please pick another." ])
          expect(AppointmentRequest.count).to eq(1)
        end
      end

      response "422", "Patient that isn't an object" do
        let(:body) { { service_id: service.id, starts_at: "2026-12-16T10:30:00+00:00", patient: "Ana" } }

        run_test! do
          expect(response.parsed_body["errors"].keys).to contain_exactly("patient.name", "patient.email")
        end
      end

      response "422", "Empty body" do
        let(:body) { {} }

        run_test! do
          expect(response.parsed_body["errors"].keys)
            .to contain_exactly("service_id", "starts_at", "patient.name", "patient.email")
        end
      end

      response "409", "Another pending request for this patient was saved at the same time " \
                      "(a safety net: same-email submits wait for each other, so this should not happen)" do
        schema type: :object, properties: { error: { type: :string } }, required: [ "error" ]

        let(:body) do
          { service_id: service.id, starts_at: "2026-12-16T10:30:00+00:00",
            patient: { name: "Ana Silva", email: "ana@example.com" } }
        end

        # Hits the real index: a second pending request for one patient.
        before do
          allow(AppointmentRequests::Create).to receive(:call) do
            patient = create(:patient)
            create_list(:appointment_request, 2, patient:)
          end
        end

        run_test! do
          expect(response.parsed_body["error"])
            .to eq("Another request for this email was sent at the same time. Please try again.")
        end
      end
    end
  end

  # Outside the Swagger docs: JSON can send starts_at as any type, and none
  # of them may be a 500.
  describe "POST with a starts_at that isn't a string" do
    let(:service) { create(:service) }

    [ 123, true, [ "2026-12-16T10:30:00+00:00" ], { "at" => "10:30" } ].each do |starts_at|
      it "answers 422 for #{starts_at.class}" do
        post "/api/v1/appointment_requests", as: :json, params: {
          service_id: service.id, starts_at:, patient: { name: "Ana Silva", email: "ana@example.com" }
        }

        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body.dig("errors", "starts_at")).to eq([ "is invalid" ])
      end
    end
  end

  # Outside the Swagger docs: Ruby would roll 30 February over to March.
  describe "POST with a date that doesn't exist" do
    it "answers 422 instead of booking another day" do
      post "/api/v1/appointment_requests", as: :json, params: {
        service_id: create(:service).id,
        starts_at: "#{Date.current.year + 1}-02-30T10:00:00+00:00",
        patient: { name: "Ana Silva", email: "ana@example.com" }
      }

      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body.dig("errors", "starts_at")).to eq([ "is invalid" ])
    end
  end
end
