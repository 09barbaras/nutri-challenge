require "rails_helper"

RSpec.describe NutritionistSerializer do
  subject(:json) do
    described_class.new(nutritionist, params: { base_url: "http://example.test" }).to_h
  end

  context "with an avatar" do
    let(:nutritionist) { create(:nutritionist, avatar_url: "/avatars/avatar-02.svg") }

    it "returns only the public fields" do
      expect(json.keys).to contain_exactly("id", "name", "title", "license_number", "avatar_url", "services")
    end

    # The order comes from NutritionistSearch (nearest first), not the serializer.
    it "nests the services" do
      create(:service, nutritionist: nutritionist, name: "Sports nutrition")
      create(:service, nutritionist: nutritionist, name: "Follow-up")

      expect(json["services"].pluck("name")).to contain_exactly("Follow-up", "Sports nutrition")
    end

    it "returns the field values" do
      expect(json).to include(
        "id" => nutritionist.id,
        "name" => nutritionist.name,
        "title" => nutritionist.title,
        "license_number" => nutritionist.license_number
      )
    end

    it "makes avatar_url a full URL" do
      expect(json["avatar_url"]).to eq("http://example.test/avatars/avatar-02.svg")
    end
  end

  context "without an avatar" do
    let(:nutritionist) { create(:nutritionist, avatar_url: nil) }

    it "returns a null avatar_url" do
      expect(json["avatar_url"]).to be_nil
    end
  end
end
