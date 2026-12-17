# The standard spatial index for a geography column: it serves radius
# (ST_DWithin) and nearest-neighbour (<->) queries as the data grows.
# Today's search orders by MIN(ST_Distance) over a handful of rows, which
# doesn't use it.
class AddGistIndexToLocationsCoords < ActiveRecord::Migration[8.1]
  def change
    add_index :locations, :coords, using: :gist
  end
end
