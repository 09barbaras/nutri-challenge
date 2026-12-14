module Api
  module V1
    class NutritionistsController < ApplicationController
      def index
        nutritionists = Nutritionist.includes(services: :location).order(:name)
        serialized = NutritionistSerializer.new(nutritionists, params: { base_url: request.base_url }).to_h

        render json: { nutritionists: serialized }
      end
    end
  end
end
