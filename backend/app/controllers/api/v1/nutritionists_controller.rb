module Api
  module V1
    class NutritionistsController < ApplicationController
      include Pagy::Method

      def index
        search = NutritionistSearch.new(q: params[:q])
        pagy, nutritionists = pagy(search.call)
        serialized = NutritionistSerializer.new(
          search.with_services(nutritionists), params: { base_url: request.base_url }
        ).to_h

        render json: { nutritionists: serialized, meta: PaginationSerializer.new(pagy).to_h }
      end
    end
  end
end
