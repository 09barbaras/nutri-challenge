# Nutritionists whose name, or any of whose service names, contains q.
# Case- and accent-insensitive; uses the trigram indexes on
# immutable_unaccent(name). A blank q returns everyone.
class NutritionistSearch
  MATCH = "immutable_unaccent(%s) ILIKE immutable_unaccent(:pattern)".freeze

  def initialize(q: nil)
    @q = q.to_s.strip
  end

  def call
    scope = Nutritionist.order(:name)
    return scope if @q.empty?

    pattern = "%#{Nutritionist.sanitize_sql_like(@q)}%"
    by_name = Nutritionist.where(format(MATCH, "nutritionists.name"), pattern:).select(:id)
    by_service = Service.where(format(MATCH, "services.name"), pattern:).select(:nutritionist_id)

    # A UNION (not OR) lets each side use its own trigram index.
    scope.where(Nutritionist.arel_table[:id].in(Arel::Nodes::Union.new(by_name.arel, by_service.arel)))
  end
end
