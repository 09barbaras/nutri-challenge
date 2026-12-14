# Nutritionists whose name, or any of whose service names, contains q,
# nearest to Braga first.
#
# Matching is case- and accent-insensitive and uses the trigram indexes
# on immutable_unaccent(name). A blank q returns everyone.
#
# A nutritionist's distance is to their nearest service. When they were
# found only through a service name, it is to the nearest service that
# matched instead. Ties go by name; nutritionists with no services come
# last.
#
# with_services loads each nutritionist's services in the same spirit:
# nearest first, and the matching ones first when the nutritionist was
# found only through a service name (so the card opens on it).
class NutritionistSearch
  MATCH = "immutable_unaccent(%s) ILIKE immutable_unaccent(:pattern)".freeze

  # Braga city centre. F1.9 replaces it with the guest's location.
  ORIGIN = "SRID=4326;POINT(-8.4200 41.5503)".freeze

  def initialize(q: nil)
    @q = q.to_s.strip
  end

  def call
    Nutritionist
      .where(matching_ids)
      .joins("LEFT JOIN (#{distances.to_sql}) distances ON distances.nutritionist_id = nutritionists.id")
      .order(Arel.sql("#{distance} ASC NULLS LAST"), :name)
  end

  # Loads the nutritionists (e.g. one page of #call) with their services
  # and locations, the services in card order.
  def with_services(nutritionists)
    nutritionists.to_a.tap do |records|
      ActiveRecord::Associations::Preloader.new(records:, associations: :services, scope: service_order).call
      ActiveRecord::Associations::Preloader.new(records: records.flat_map(&:services), associations: :location).call
    end
  end

  private

  def pattern
    "%#{Nutritionist.sanitize_sql_like(@q)}%"
  end

  def name_matches
    Nutritionist.sanitize_sql_array([ format(MATCH, "nutritionists.name"), { pattern: } ])
  end

  def service_matches
    Service.sanitize_sql_array([ format(MATCH, "services.name"), { pattern: } ])
  end

  # Found by name (or no term): the nearest service. Found only by a
  # service: the nearest matching service.
  def distance
    return "distances.nearest" if @q.empty?

    "CASE WHEN #{name_matches} THEN distances.nearest ELSE distances.matching END"
  end

  # nil (no filter) when q is blank.
  def matching_ids
    return if @q.empty?

    by_name = Nutritionist.where(name_matches).select(:id)
    by_service = Service.where(service_matches).select(:nutritionist_id)

    # A UNION (not OR) lets each side use its own trigram index.
    Nutritionist.arel_table[:id].in(Arel::Nodes::Union.new(by_name.arel, by_service.arel))
  end

  def meters
    Service.sanitize_sql_array([ "ST_Distance(locations.coords, ST_GeogFromText(?))", ORIGIN ])
  end

  # Matching services first only for nutritionists found through a
  # service name alone; then nearest; then by name.
  def service_order
    order = [ Arel.sql(meters), :name ]
    unless @q.empty?
      order.unshift(Arel.sql("CASE WHEN #{service_matches} AND NOT #{name_matches} THEN 0 ELSE 1 END"))
    end

    # reorder: replaces the association's default order(:name).
    Service.joins(:location, :nutritionist).reorder(*order)
  end

  # Per nutritionist: the nearest service overall, and the nearest
  # service that matched q (NULL when none did, or q is blank).
  def distances
    matching = @q.empty? ? "NULL::float" : "MIN(#{meters}) FILTER (WHERE #{service_matches})"

    Service.joins(:location).group(:nutritionist_id)
           .select(:nutritionist_id, "MIN(#{meters}) AS nearest", "#{matching} AS matching")
  end
end
