require "rails_helper"

RSpec.describe NutritionistSearch do
  def search(q)
    described_class.new(q:).call
  end

  let!(:joao) { create(:nutritionist, name: "João Silva") }
  let!(:ana) { create(:nutritionist, name: "Ana Costa") }
  let!(:rui) { create(:nutritionist, name: "Rui Lopes") }

  before do
    create(:service, nutritionist: joao, name: "First consultation")
    create(:service, nutritionist: ana, name: "Follow-up consultation")
    create(:service, nutritionist: ana, name: "Follow-up online")
  end

  it "returns everyone, by name, when q is empty" do
    expect(search(nil)).to eq([ ana, joao, rui ])
    expect(search("")).to eq([ ana, joao, rui ])
    expect(search("   ")).to eq([ ana, joao, rui ])
  end

  it "matches a substring of the nutritionist's name" do
    expect(search("silv")).to eq([ joao ])
  end

  it "matches a substring of any service name" do
    expect(search("follow")).to eq([ ana ])
  end

  it "matches name or service in one search" do
    create(:service, nutritionist: rui, name: "Silva method")
    expect(search("silva")).to eq([ joao, rui ])
  end

  it "ignores case" do
    expect(search("FOLLOW-UP")).to eq([ ana ])
  end

  it "ignores accents in the term and in the data" do
    expect(search("joao")).to eq([ joao ])
    expect(search("JOÃO")).to eq([ joao ])
    expect(search("Ána")).to eq([ ana ])
  end

  it "returns a nutritionist once when several services match" do
    expect(search("consultation")).to eq([ ana, joao ])
  end

  it "finds a nutritionist with no services by name" do
    expect(search("rui")).to eq([ rui ])
  end

  it "treats % and _ as literal characters" do
    expect(search("%")).to be_empty
    expect(search("_")).to be_empty
    create(:service, nutritionist: rui, name: "Diet 100%")
    expect(search("100%")).to eq([ rui ])
  end

  it "returns no one when nothing matches" do
    expect(search("xyz")).to be_empty
  end
end
