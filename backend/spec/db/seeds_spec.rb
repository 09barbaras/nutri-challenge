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

  describe "pending requests" do
    def upcoming_for(license_number)
      AppointmentRequest.upcoming_pending.where(nutritionist: Nutritionist.find_by!(license_number:))
    end

    it "gives the seed patients real first and last names, also on an existing database" do
      create(:patient, email: "seed-patient-1@example.com", name: "Seed Patient 1")

      seed

      names = Patient.where("email LIKE 'seed-patient-%'").pluck(:name)
      expect(names.size).to eq(14)
      expect(names).to all(match(/\A\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+\z/))
      expect(names.uniq.size).to eq(14)
    end

    it "gives 1847N seven upcoming ones (3 carousel pages) and one already past" do
      seed

      expect(upcoming_for("1847N").count).to eq(7)
      expect(AppointmentRequest.pending.where(nutritionist: Nutritionist.find_by!(license_number: "1847N"))
        .where(starts_at: ..Time.current).count).to eq(1)
    end

    it "gives 1847N an overlapping group of three and a back-to-back pair" do
      seed

      requests = upcoming_for("1847N").to_a
      overlapping = requests.select { |a| requests.any? { |b| b != a && a.starts_at < b.ends_at && b.starts_at < a.ends_at } }
      back_to_back = requests.select { |a| requests.any? { |b| b.starts_at == a.ends_at || b.ends_at == a.starts_at } }

      expect(overlapping.size).to eq(3)
      expect(back_to_back.size).to eq(2)
    end

    it "gives a few other nutritionists one or two" do
      seed

      expect(upcoming_for("2210N").count).to eq(2)
      expect(upcoming_for("4421N").count).to eq(1)
    end

    it "never overlaps an accepted request of the same nutritionist" do
      seed

      clashes = AppointmentRequest.pending.select do |pending|
        AppointmentRequest.accepted.where(nutritionist_id: pending.nutritionist_id)
          .where("starts_at < ? AND ends_at > ?", pending.ends_at, pending.starts_at).exists?
      end
      expect(clashes).to be_empty
    end

    it "never overlaps an accepted request left by an earlier run" do
      travel_to(Time.zone.local(2026, 12, 16, 8)) { seed } # Wednesday
      travel_to(Time.zone.local(2026, 12, 18, 8)) { seed } # Friday: Thursday is now the past

      clashes = AppointmentRequest.pending.select do |pending|
        AppointmentRequest.accepted.where(nutritionist_id: pending.nutritionist_id)
          .where("starts_at < ? AND ends_at > ?", pending.ends_at, pending.starts_at).exists?
      end
      expect(clashes).to be_empty
    end

    it "keeps one pending request per seed patient and moves it forward on a later run" do
      travel_to(Time.zone.local(2026, 12, 16, 8)) { seed }

      travel_to(Time.zone.local(2026, 12, 23, 8)) do
        expect { seed }.to not_change(AppointmentRequest.pending, :count)
        expect(upcoming_for("1847N").count).to eq(7)
      end
    end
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
