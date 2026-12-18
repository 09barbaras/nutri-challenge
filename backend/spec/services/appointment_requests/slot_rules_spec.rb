require "rails_helper"

RSpec.describe AppointmentRequests::SlotRules do
  # Tuesday 15 December 2026, 10:00 in Lisbon.
  let(:now) { Time.zone.local(2026, 12, 15, 10, 0) }

  def error_for(starts_at, duration_minutes: 60)
    described_class.error_for(starts_at, ends_at: starts_at + duration_minutes.minutes, now:)
  end

  def at(day, hour, min = 0, month: 12, year: 2026)
    Time.zone.local(year, month, day, hour, min)
  end

  it "accepts a weekday slot on the half hour" do
    expect(error_for(at(16, 10, 30))).to be_nil
  end

  it "accepts the first slot, 09:00" do
    expect(error_for(at(16, 9))).to be_nil
  end

  it "accepts a slot that ends exactly at 19:00" do
    expect(error_for(at(16, 18), duration_minutes: 60)).to be_nil
  end

  it "accepts a later slot today" do
    expect(error_for(at(15, 10, 30))).to be_nil
  end

  it "reads times in Lisbon, whatever zone they arrive in" do
    utc_ten = Time.utc(2026, 12, 16, 10, 0) # 10:00 in Lisbon in winter

    expect(error_for(utc_ten)).to be_nil
  end

  it "rejects a time in the past" do
    expect(error_for(at(15, 9, 30))).to eq("must be in the future")
  end

  it "rejects the current time" do
    expect(error_for(now)).to eq("must be in the future")
  end

  it "rejects a Saturday" do
    expect(error_for(at(19, 10))).to eq("must be on a weekday")
  end

  it "rejects a Sunday" do
    expect(error_for(at(20, 10))).to eq("must be on a weekday")
  end

  it "rejects a time off the half-hour grid" do
    expect(error_for(at(16, 10, 15))).to eq("must start on the hour or half hour")
  end

  it "rejects seconds past the mark" do
    expect(error_for(at(16, 10) + 1.second)).to eq("must start on the hour or half hour")
  end

  it "rejects a start before 09:00" do
    expect(error_for(at(16, 8, 30))).to eq("must start at 09:00 or later")
  end

  it "rejects an appointment that ends after 19:00" do
    expect(error_for(at(16, 18, 30), duration_minutes: 60)).to eq("must end by 19:00")
  end

  it "accepts the last day 6 months ahead" do
    expect(error_for(at(15, 10, month: 6, year: 2027))).to be_nil
  end

  it "rejects a day more than 6 months ahead" do
    expect(error_for(at(16, 10, month: 6, year: 2027))).to eq("must be within 6 months")
  end

  context "in Portuguese" do
    around { |example| I18n.with_locale(:pt) { example.run } }

    {
      "in the past" => [ [ 15, 9, 30 ], "tem de ser no futuro" ],
      "on a Saturday" => [ [ 19, 10 ], "tem de ser num dia útil" ],
      "off the half-hour grid" => [ [ 16, 10, 15 ], "tem de começar à hora certa ou à meia hora" ],
      "before 09:00" => [ [ 16, 8, 30 ], "tem de começar às 09:00 ou depois" ],
      "ending after 19:00" => [ [ 16, 18, 30 ], "tem de terminar até às 19:00" ]
    }.each do |case_name, (time, message)|
      it "reports a start #{case_name}" do
        expect(error_for(at(*time))).to eq(message)
      end
    end

    it "reports a day more than 6 months ahead" do
      expect(error_for(at(16, 10, month: 6, year: 2027))).to eq("tem de ser nos próximos 6 meses")
    end
  end
end
