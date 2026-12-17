require "swagger_helper"

RSpec.describe "The signed-in nutritionist's appointment requests", type: :request do
  path "/api/v1/appointment_requests" do
    get "Lists the nutritionist's pending requests that start in the future, soonest first, 3 per page" do
      tags "Appointment requests"
      produces "application/json"
      security [ { nutritionist: [] } ]
      parameter name: :page, in: :query, type: :integer, required: false,
                description: "Page number, from 1. Missing or invalid means 1; past the last page returns an empty list."

      let(:nutritionist) { create(:nutritionist, name: "Ana Rodrigues") }
      let(:"X-Nutritionist-Id") { nutritionist.id }
      let(:service) { create(:service, nutritionist:, name: "Follow-up") }

      def request_at(days, hour = 10, **attributes)
        starts_at = days.days.from_now.change(hour:)
        create(:appointment_request, service:, starts_at:, ends_at: starts_at + 45.minutes, **attributes)
      end

      response "200", "Pending requests listed" do
        schema type: :object,
               properties: {
                 nutritionist: {
                   type: :object,
                   properties: { id: { type: :integer }, name: { type: :string } },
                   required: %w[id name]
                 },
                 appointment_requests: {
                   type: :array,
                   items: { "$ref" => "#/components/schemas/nutritionist_request" }
                 },
                 meta: { "$ref" => "#/components/schemas/pagination" }
               },
               required: %w[nutritionist appointment_requests meta]

        let!(:later) { request_at(14, patient: create(:patient, name: "Rui Costa", email: "rui@example.com")) }
        let!(:sooner) { request_at(7) }

        before do
          request_at(7, 11, status: :accepted)
          request_at(7, 12, status: :rejected)
          request_at(7, 13, status: :cancelled)
          request_at(7).update_columns(starts_at: 1.hour.ago, ends_at: 15.minutes.from_now)
          create(:appointment_request) # another nutritionist's
        end

        run_test! do
          body = response.parsed_body

          expect(body["nutritionist"]).to eq("id" => nutritionist.id, "name" => "Ana Rodrigues")
          expect(body["appointment_requests"].pluck("id")).to eq([ sooner.id, later.id ])
          expect(body["appointment_requests"].last).to include(
            "patient" => { "name" => "Rui Costa", "email" => "rui@example.com" },
            "service" => { "id" => service.id, "name" => "Follow-up" },
            "starts_at" => later.starts_at.iso8601,
            "ends_at" => later.ends_at.iso8601
          )
          expect(body["meta"]).to eq("page" => 1, "pages" => 1, "count" => 2, "series" => [ { "current" => 1 } ])
          expect(body["appointment_requests"].pluck("overlapping_pending_count")).to eq([ 0, 0 ])
        end
      end

      response "200", "Each request counts the pending requests that accepting it would reject" do
        let!(:first) { request_at(7) }
        let!(:overlapping) { request_at(7).tap { it.update!(starts_at: it.starts_at + 15.minutes) } } # 10:15–10:45
        let!(:apart) { request_at(7, 11) }

        run_test! do
          counts = response.parsed_body["appointment_requests"].to_h { [ it["id"], it["overlapping_pending_count"] ] }

          expect(counts).to eq(first.id => 1, overlapping.id => 1, apart.id => 0)
        end
      end

      response "200", "Second page, 3 per page" do
        let(:page) { 2 }
        let!(:requests) { (1..4).map { |day| request_at(day) } }

        run_test! do
          body = response.parsed_body

          expect(body["appointment_requests"].pluck("id")).to eq([ requests.last.id ])
          expect(body["meta"]).to include("page" => 2, "pages" => 2, "count" => 4)
        end
      end

      response "401", "No nutritionist picked" do
        schema "$ref" => "#/components/schemas/error"
        let(:"X-Nutritionist-Id") { nil }

        run_test! { expect(response.parsed_body).to eq("error" => "Unauthorized") }
      end

      response "401", "Unknown nutritionist" do
        schema "$ref" => "#/components/schemas/error"
        let(:"X-Nutritionist-Id") { 0 }

        run_test! { expect(response.parsed_body).to eq("error" => "Unauthorized") }
      end
    end
  end

  path "/api/v1/appointment_requests/{id}/reject" do
    parameter name: :id, in: :path, type: :integer, required: true

    patch "Rejects one of the nutritionist's pending requests that hasn't started" do
      tags "Appointment requests"
      produces "application/json"
      security [ { nutritionist: [] } ]
      parameter "$ref" => "#/components/parameters/accept_language"
      description "Another nutritionist's request is a 404, like a missing one."

      let(:nutritionist) { create(:nutritionist) }
      let(:service) { create(:service, nutritionist:, name: "Follow-up") }
      let(:appointment_request) do
        create(:appointment_request, service:, starts_at: 1.week.from_now.change(hour: 10),
                                     patient: create(:patient, name: "Rui Costa", email: "rui@example.com"))
      end
      let(:"X-Nutritionist-Id") { nutritionist.id }
      let(:id) { appointment_request.id }

      response "200", "Request rejected" do
        schema type: :object,
               properties: { appointment_request: { "$ref" => "#/components/schemas/nutritionist_request" } },
               required: [ "appointment_request" ]

        run_test! do
          expect(response.parsed_body["appointment_request"]).to include(
            "id" => appointment_request.id,
            "patient" => { "name" => "Rui Costa", "email" => "rui@example.com" },
            "service" => { "id" => service.id, "name" => "Follow-up" }
          )
          expect(appointment_request.reload).to be_rejected
        end
      end

      response "401", "No nutritionist picked" do
        schema "$ref" => "#/components/schemas/error"
        let(:"X-Nutritionist-Id") { nil }

        run_test! do
          expect(response.parsed_body).to eq("error" => "Unauthorized")
          expect(appointment_request.reload).to be_pending
        end
      end

      response "404", "Unknown request" do
        schema "$ref" => "#/components/schemas/error"
        let(:id) { 0 }

        run_test! { expect(response.parsed_body).to eq("error" => "Not found") }
      end

      response "404", "Another nutritionist's request" do
        schema "$ref" => "#/components/schemas/error"
        let(:"X-Nutritionist-Id") { create(:nutritionist).id }

        run_test! do
          expect(response.parsed_body).to eq("error" => "Not found")
          expect(appointment_request.reload).to be_pending
        end
      end

      response "409", "Already answered or cancelled" do
        schema "$ref" => "#/components/schemas/error"
        before { appointment_request.update!(status: :accepted, answered_at: 1.hour.ago) }

        run_test! do
          expect(response.parsed_body).to eq("error" => "This request was already answered.")
          expect(appointment_request.reload).to be_accepted
        end
      end

      response "422", "Already started" do
        schema "$ref" => "#/components/schemas/error"
        before { appointment_request.update_columns(starts_at: 1.hour.ago, ends_at: 15.minutes.from_now) }

        run_test! do
          expect(response.parsed_body).to eq("error" => "This request has expired.")
          expect(appointment_request.reload).to be_pending
        end
      end
    end
  end

  path "/api/v1/appointment_requests/{id}/accept" do
    parameter name: :id, in: :path, type: :integer, required: true

    patch "Accepts one of the nutritionist's pending requests that hasn't started" do
      tags "Appointment requests"
      produces "application/json"
      security [ { nutritionist: [] } ]
      parameter "$ref" => "#/components/parameters/accept_language"
      description "The nutritionist's other pending requests that overlap it are rejected and their ids " \
                  "returned as auto_rejected_ids (back-to-back ones stay). Another nutritionist's request " \
                  "is a 404, like a missing one."

      let(:nutritionist) { create(:nutritionist) }
      let(:service) { create(:service, nutritionist:, name: "Follow-up") }
      let(:starts_at) { 1.week.from_now.change(hour: 10) }
      let(:appointment_request) do
        create(:appointment_request, service:, starts_at:,
                                     patient: create(:patient, name: "Rui Costa", email: "rui@example.com"))
      end
      let(:"X-Nutritionist-Id") { nutritionist.id }
      let(:id) { appointment_request.id }

      response "200", "Request accepted, overlapping pending requests rejected" do
        schema type: :object,
               properties: {
                 appointment_request: { "$ref" => "#/components/schemas/nutritionist_request" },
                 auto_rejected_ids: { type: :array, items: { type: :integer } }
               },
               required: %w[appointment_request auto_rejected_ids]

        let!(:overlapping) { create(:appointment_request, service:, starts_at: starts_at + 15.minutes) }

        run_test! do
          body = response.parsed_body
          expect(body["appointment_request"]).to include(
            "id" => appointment_request.id,
            "patient" => { "name" => "Rui Costa", "email" => "rui@example.com" },
            "service" => { "id" => service.id, "name" => "Follow-up" }
          )
          expect(body["auto_rejected_ids"]).to eq([ overlapping.id ])
          expect(body["appointment_request"]).not_to have_key("overlapping_pending_count")
          expect(appointment_request.reload).to be_accepted
          expect(overlapping.reload).to be_rejected
        end
      end

      response "401", "No nutritionist picked" do
        schema "$ref" => "#/components/schemas/error"
        let(:"X-Nutritionist-Id") { nil }

        run_test! do
          expect(response.parsed_body).to eq("error" => "Unauthorized")
          expect(appointment_request.reload).to be_pending
        end
      end

      response "404", "Unknown request" do
        schema "$ref" => "#/components/schemas/error"
        let(:id) { 0 }

        run_test! { expect(response.parsed_body).to eq("error" => "Not found") }
      end

      response "404", "Another nutritionist's request" do
        schema "$ref" => "#/components/schemas/error"
        let(:"X-Nutritionist-Id") { create(:nutritionist).id }

        run_test! do
          expect(response.parsed_body).to eq("error" => "Not found")
          expect(appointment_request.reload).to be_pending
        end
      end

      response "409", "Already answered or cancelled" do
        schema "$ref" => "#/components/schemas/error"
        before { appointment_request.update!(status: :rejected, answered_at: 1.hour.ago) }

        run_test! do
          expect(response.parsed_body).to eq("error" => "This request was already answered.")
          expect(appointment_request.reload).to be_rejected
        end
      end

      response "409", "The time overlaps an accepted request" do
        schema "$ref" => "#/components/schemas/error"
        before do
          create(:appointment_request, service:, starts_at: starts_at + 15.minutes,
                                       status: :accepted, answered_at: 1.day.ago)
        end

        run_test! do
          expect(response.parsed_body).to eq("error" => "This time was just taken.")
          expect(appointment_request.reload).to be_pending
        end
      end

      response "422", "Already started" do
        schema "$ref" => "#/components/schemas/error"
        before { appointment_request.update_columns(starts_at: 1.hour.ago, ends_at: 15.minutes.from_now) }

        run_test! do
          expect(response.parsed_body).to eq("error" => "This request has expired.")
          expect(appointment_request.reload).to be_pending
        end
      end
    end
  end
end
