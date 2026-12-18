class AppointmentRequest < ApplicationRecord
  belongs_to :patient
  belongs_to :nutritionist
  belongs_to :service

  enum :status, {
    pending: "pending", accepted: "accepted", rejected: "rejected", cancelled: "cancelled"
  }, default: :pending, validate: true

  # Pending and not started: the only requests a nutritionist can answer.
  # A pending request whose time has passed is hidden and can't be answered.
  scope :answerable, ->(now = Time.current) { pending.where(arel_table[:starts_at].gt(now)) }

  # Requests whose time overlaps [starts_at, ends_at). The exclusion
  # constraint's own rule (half-open ranges), so back-to-back requests
  # don't overlap.
  scope :overlapping, lambda { |starts_at, ends_at|
    where("tstzrange(starts_at, ends_at, '[)') && tstzrange(?, ?, '[)')", starts_at, ends_at)
  }

  # The nutritionist's accepted requests in [starts_at, ends_at): a new
  # request there can't be made.
  scope :accepted_overlapping, lambda { |nutritionist_id, starts_at, ends_at|
    accepted.where(nutritionist_id:).overlapping(starts_at, ends_at)
  }

  # What a nutritionist still has to answer, soonest first.
  scope :upcoming_pending, -> { answerable.order(:starts_at, :id) }

  # For each of these requests, how many requests accepting it would reject
  # (see #overlapping_answerable). One query: each request's set, tagged with
  # its id, joined with UNION ALL and grouped. Requests with none are left
  # out of the hash.
  def self.overlapping_pending_counts(requests, now: Time.current)
    return {} if requests.empty?

    tagged = requests.map do |request|
      request_id = Arel::Nodes::As.new(Arel::Nodes.build_quoted(request.id), Arel.sql("request_id"))
      request.overlapping_answerable(now).select(request_id).arel
    end
    union = tagged.reduce { |all, one| Arel::Nodes::UnionAll.new(all, one) }
    unscoped.from(Arel::Nodes::TableAlias.new(Arel::Nodes::Grouping.new(union), "tagged")).group(:request_id).count
  end

  # Reject and Accept: answer the answerable requests in this scope and
  # return their ids. Reject uses it for one request, Accept for the request
  # and then its overlapping ones. The rows are locked first (id order), so a
  # concurrent answer is waited for and a request no longer pending is
  # skipped, never overwritten. update_all skips validations and callbacks
  # on purpose: only status and timestamps change.
  def self.reject_pending(now: Time.current) = answer_pending(:rejected, now)

  def self.accept_pending(now: Time.current) = answer_pending(:accepted, now)

  def self.answer_pending(status, now)
    transaction do
      ids = answerable(now).order(:id).lock.ids
      where(id: ids).update_all(status:, answered_at: now, updated_at: now)
      ids
    end
  end
  private_class_method :answer_pending

  # The nutritionist's other answerable requests that overlap this one:
  # what Accept rejects, and what the list's warning counts.
  def overlapping_answerable(now = Time.current)
    self.class.answerable(now).where(nutritionist_id:).where.not(id:).overlapping(starts_at, ends_at)
  end

  validates :starts_at, :ends_at, presence: true
  # The language of the patient's emails (F6), set once when the request is
  # made; the database CHECK backs it.
  attr_readonly :locale
  validates :locale, inclusion: { in: ->(_) { I18n.available_locales.map(&:to_s) } }
  validate :ends_after_start
  validate :nutritionist_matches_service

  private

  def ends_after_start
    return if starts_at.blank? || ends_at.blank? || ends_at > starts_at

    errors.add(:ends_at, "must be after the start")
  end

  def nutritionist_matches_service
    return if service.blank? || nutritionist_id == service.nutritionist_id

    errors.add(:nutritionist, "must match the service's nutritionist")
  end
end
