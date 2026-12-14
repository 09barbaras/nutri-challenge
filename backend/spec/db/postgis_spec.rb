require "rails_helper"

RSpec.describe "PostGIS extension" do
  it "is enabled in the database" do
    version = ActiveRecord::Base.connection.select_value("SELECT PostGIS_Version()")

    expect(version).to start_with("3.5")
  end
end
