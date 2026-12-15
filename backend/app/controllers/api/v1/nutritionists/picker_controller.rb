module Api
  module V1
    module Nutritionists
      # Only for the impersonation picker (/nutritionists): the app has no
      # authentication (per the brief), so a visitor picks which
      # nutritionist to act as. Not the search endpoint: no filter, no
      # pagination, no distance.
      class PickerController < ApplicationController
        def index
          nutritionists = Nutritionist.with_pending_count
          serialized = NutritionistPickerSerializer.new(
            nutritionists, params: { base_url: request.base_url }
          ).to_h

          render json: { nutritionists: serialized }
        end
      end
    end
  end
end
