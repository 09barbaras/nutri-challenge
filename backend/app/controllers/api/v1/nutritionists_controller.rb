module Api
  module V1
    class NutritionistsController < ApplicationController
      include Pagy::Method

      def index
        origin = Geo::ResolveOrigin.call(location: params[:location], lat: params[:lat], lng: params[:lng])
        search = NutritionistSearch.new(q: params[:q], origin:)
        pagy, nutritionists = pagy(search.call)
        serialized = NutritionistSerializer.new(
          search.with_services(nutritionists), params: { base_url: request.base_url, origin: }
        ).to_h
        meta = PaginationSerializer.new(pagy).to_h.merge("origin" => OriginSerializer.new(origin).to_h)

        render json: { nutritionists: serialized, meta: }
      end
    end
  end
end
