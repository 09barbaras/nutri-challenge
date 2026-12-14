# Pagination meta for a Pagy::Offset. Pagy's series ([1, :gap, 5, "6", 7])
# becomes JSON the frontend can render as-is: page numbers, "gap", and the
# current page as {current: 6}. Out of range, no page is marked current.
class PaginationSerializer
  include Alba::Resource

  attributes :page, :pages, :count

  attribute :series do |pagy|
    # #series is protected: Pagy keeps it for its own nav helpers.
    pagy.send(:series).map do |item|
      case item
      when :gap then "gap"
      when String then { "current" => item.to_i }
      else item
      end
    end
  end
end
