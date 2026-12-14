module Api
  module V1
    class NutritionistsController < ApplicationController
      include Pagy::Method

      def index
        pagy, nutritionists = pagy(NutritionistSearch.new(q: params[:q]).call)
        serialized = NutritionistSerializer.new(
          nutritionists.includes(services: :location), params: { base_url: request.base_url }
        ).to_h

        render json: { nutritionists: serialized, meta: PaginationSerializer.new(pagy).to_h }
      end
    end
  end
end
