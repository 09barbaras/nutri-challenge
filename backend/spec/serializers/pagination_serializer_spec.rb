require "rails_helper"

RSpec.describe PaginationSerializer do
  def meta(count:, page:)
    described_class.new(Pagy::Offset.new(count:, page:, limit: 5)).to_h
  end

  it "returns page, pages, count and the series with the current page marked" do
    expect(meta(count: 12, page: 2)).to eq(
      "page" => 2,
      "pages" => 3,
      "count" => 12,
      "series" => [ 1, { "current" => 2 }, 3 ]
    )
  end

  it "uses 7 slots with gaps only above 7 pages" do
    expect(meta(count: 35, page: 4)["series"]).to eq([ 1, 2, 3, { "current" => 4 }, 5, 6, 7 ])
    expect(meta(count: 60, page: 6)["series"]).to eq([ 1, "gap", 5, { "current" => 6 }, 7, "gap", 12 ])
  end

  it "returns a single current page when there is nothing to list" do
    expect(meta(count: 0, page: 1)).to eq("page" => 1, "pages" => 1, "count" => 0, "series" => [ { "current" => 1 } ])
  end

  it "marks no page as current when the page is out of range" do
    expect(meta(count: 12, page: 9)).to include("page" => 9, "pages" => 3, "series" => [ 1, 2, 3 ])
  end
end
