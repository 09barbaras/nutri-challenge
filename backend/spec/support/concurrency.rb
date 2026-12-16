# For specs where threads must see each other's rows: tag the group with
# `:concurrency`. It then runs outside the per-example transaction (real
# commits) and truncates the tables after each example.
module Concurrency
  TABLES = %w[appointment_requests patients services nutritionists locations].freeze

  # Runs `first` until it has executed SQL matching `after`, then runs
  # `second` in that gap, each on its own connection. `first` waits for
  # `second` at most 1 s, so when `second` blocks on a lock `first` holds,
  # `first` goes on, commits and lets `second` through. Fails if `first`
  # never runs matching SQL. Returns both results.
  def run_with_first_paused(after:, first:, second:)
    paused = Concurrent::CountDownLatch.new(1)
    second_done = Concurrent::CountDownLatch.new(1)
    pause = lambda do |*, payload|
      next unless Thread.current[:pause_after] && payload[:sql].match?(after)

      Thread.current[:pause_after] = false
      paused.count_down
      second_done.wait(1)
    end

    ActiveSupport::Notifications.subscribed(pause, "sql.active_record") do
      first_thread = Thread.new do
        Thread.current[:pause_after] = true
        on_own_connection(first)
      end
      second_thread = Thread.new do
        raise "first never ran SQL matching #{after.inspect}" unless paused.wait(2)

        on_own_connection(second).tap { second_done.count_down }
      end
      [ first_thread.value, second_thread.value ]
    end
  end

  def on_own_connection(work)
    ActiveRecord::Base.connection_pool.with_connection { work.call }
  end
end

RSpec.shared_context "with real commits" do
  self.use_transactional_tests = false

  after { ActiveRecord::Base.connection.truncate_tables(*Concurrency::TABLES) }
end

RSpec.configure do |config|
  config.include Concurrency, :concurrency
  config.include_context "with real commits", :concurrency
end
