# Where a search measures distances from (a Geo::Origin). fallback is true
# only when a typed location wasn't found, so the UI shows a banner.
class OriginSerializer
  include Alba::Resource

  attributes :query, :name, :fallback
end
