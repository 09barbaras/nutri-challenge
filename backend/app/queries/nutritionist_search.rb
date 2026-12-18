# Nutritionists whose name, or any of whose service names, contains q,
# nearest to the origin first (a Geo::Origin; Braga by default).
#
# Matching is case- and accent-insensitive and uses the trigram indexes
# on immutable_unaccent(name). A blank q returns everyone.
#
# A nutritionist's distance is to their nearest service. When they were
# found only through a service name, it is to the nearest service that
# matched instead. Ties go by name, then id (so pages never repeat or skip
# anyone); nutritionists with no services come last.
#
# with_services loads each nutritionist's services in the same spirit:
# nearest first, and the matching ones first when the nutritionist was
# found only through a service name (so the card opens on it). Each
# service carries distance_meters, to the origin.
#
# The SQL lives in the constants below, with :pattern and :origin as
# placeholders that only #sql fills in (escaped), so no value is ever
# pasted into the SQL itself.
class NutritionistSearch
  NAME_MATCH = "immutable_unaccent(nutritionists.name) ILIKE immutable_unaccent(:pattern)".freeze
  SERVICE_MATCH = "immutable_unaccent(services.name) ILIKE immutable_unaccent(:pattern)".freeze
  METERS = "ST_Distance(locations.coords, ST_GeogFromText(:origin))".freeze

  # Per nutritionist: the nearest service, and the nearest matching one.
  DISTANCES = <<~SQL.squish.freeze
    services.nutritionist_id,
    MIN(#{METERS}) AS nearest,
    MIN(#{METERS}) FILTER (WHERE #{SERVICE_MATCH}) AS matching
  SQL

  # Found by name: the nearest service. Found only by a service: the
  # nearest matching one. No services: last.
  NUTRITIONIST_ORDER = <<~SQL.squish.freeze
    CASE WHEN #{NAME_MATCH} THEN distances.nearest ELSE distances.matching END ASC NULLS LAST
  SQL

  # Matching services first only when found through a service alone;
  # then nearest.
  SERVICE_ORDER = <<~SQL.squish.freeze
    CASE WHEN #{SERVICE_MATCH} AND NOT #{NAME_MATCH} THEN 0 ELSE 1 END, #{METERS}
  SQL

  def initialize(q: nil, origin: Geo::Origin::BRAGA)
    @q = q.to_s.strip
    @origin = origin
  end

  def call
    Nutritionist
      .where(matching_ids)
      .joins("LEFT JOIN (#{distances.to_sql}) distances ON distances.nutritionist_id = nutritionists.id")
      .order(sql(NUTRITIONIST_ORDER), :name, :id)
  end

  # Loads the nutritionists (e.g. one page of #call) with their services
  # and locations, the services in card order.
  def with_services(nutritionists)
    # reorder: replaces the association's default order(:name).
    service_order = Service.joins(:location, :nutritionist)
      .select(Service.arel_table[Arel.star], sql("#{METERS} AS distance_meters"))
      .reorder(sql(SERVICE_ORDER), :name)

    nutritionists.to_a.tap do |records|
      ActiveRecord::Associations::Preloader.new(records:, associations: :services, scope: service_order).call
      ActiveRecord::Associations::Preloader.new(records: records.flat_map(&:services), associations: :location).call
    end
  end

  private

  # A blank q gives the pattern "%%", which matches every name, so the
  # rules above fall back to "nearest service" on their own.
  def binds
    { pattern: "%#{Nutritionist.sanitize_sql_like(@q)}%", origin: @origin.to_ewkt }
  end

  def sql(template)
    Arel.sql(Nutritionist.sanitize_sql_array([ template, binds ]))
  end

  # nil (no filter) when q is blank.
  def matching_ids
    return if @q.empty?

    by_name = Nutritionist.where(sql(NAME_MATCH)).select(:id)
    by_service = Service.where(sql(SERVICE_MATCH)).select(:nutritionist_id)

    # A UNION (not OR) lets each side use its own trigram index.
    Nutritionist.arel_table[:id].in(Arel::Nodes::Union.new(by_name.arel, by_service.arel))
  end

  def distances
    Service.joins(:location).group(:nutritionist_id).select(sql(DISTANCES))
  end
end
