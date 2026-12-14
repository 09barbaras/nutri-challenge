require "rails_helper"

RSpec::Matchers.define_negated_matcher :not_change, :change

RSpec.describe "db/seeds.rb" do
  def seed
    expect { Rails.application.load_seed }.to output.to_stdout
  end

  it "creates the seeded nutritionists" do
    seed

    expect(Nutritionist.count).to eq(15)
  end

  it "creates 10 locations across 8 cities" do
    seed

    expect(Location.count).to eq(10)
    expect(Location.distinct.pluck(:city)).to match_array(
      %w[Braga Porto Lisboa Coimbra Leiria Faro Aveiro Guimarães]
    )
  end

  it "gives every nutritionist 1 to 4 services" do
    seed

    counts = Nutritionist.left_joins(:services).group(:id).count("services.id")
    expect(counts.values).to all(be_between(1, 4))
  end

  it "shares some locations between nutritionists" do
    seed

    shared = Service.group(:location_id).having("COUNT(DISTINCT nutritionist_id) > 1").count
    expect(shared).not_to be_empty
  end

  it "gives a Follow-up service to some nutritionists but not all" do
    seed

    with_follow_up = Service.where(name: "Follow-up").distinct.count(:nutritionist_id)
    expect(with_follow_up).to be_between(1, Nutritionist.count - 1)
  end

  it "adds nothing when run again" do
    seed

    expect { seed }
      .to not_change(Nutritionist, :count)
      .and not_change(Location, :count)
      .and not_change(Service, :count)
  end

  it "keeps local edits to seeded records" do
    seed
    Nutritionist.find_by!(license_number: "2963N").update!(name: "Edited Locally")
    Service.find_by!(name: "Follow-up").update!(price_cents: 1)

    seed

    expect(Nutritionist.find_by!(license_number: "2963N").name).to eq("Edited Locally")
    expect(Service.where(price_cents: 1).count).to eq(1)
  end

  it "keeps records created locally" do
    local = create(:nutritionist, license_number: "9999N")

    seed

    expect(Nutritionist.exists?(local.id)).to be(true)
    expect(Nutritionist.count).to eq(16)
  end
end
