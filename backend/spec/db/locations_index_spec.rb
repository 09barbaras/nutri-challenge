require "rails_helper"

RSpec.describe "locations.coords index" do
  it "is a GiST index, the spatial index for a geography column" do
    definitions = ActiveRecord::Base.connection.select_values(
      "SELECT indexdef FROM pg_indexes WHERE tablename = 'locations'"
    )

    expect(definitions).to include(a_string_matching(/USING gist \(coords\)/))
  end
end
