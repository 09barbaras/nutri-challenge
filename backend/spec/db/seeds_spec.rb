require "rails_helper"

RSpec.describe "db/seeds.rb" do
  def seed
    expect { Rails.application.load_seed }.to output.to_stdout
  end

  it "creates the seeded nutritionists" do
    seed

    expect(Nutritionist.count).to eq(15)
  end

  it "adds nothing when run again" do
    seed

    expect { seed }.not_to change(Nutritionist, :count)
  end

  it "keeps local edits to seeded records" do
    seed
    Nutritionist.find_by!(license_number: "2963N").update!(name: "Edited Locally")

    seed

    expect(Nutritionist.find_by!(license_number: "2963N").name).to eq("Edited Locally")
  end

  it "keeps records created locally" do
    local = create(:nutritionist, license_number: "9999N")

    seed

    expect(Nutritionist.exists?(local.id)).to be(true)
    expect(Nutritionist.count).to eq(16)
  end
end
