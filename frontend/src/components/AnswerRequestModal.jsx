import { useMutation } from '@tanstack/react-query'
import { Calendar, Clock } from 'lucide-react'
import { rejectAppointmentRequest } from '../api/client.js'
import { formatRequestDate, formatRequestTime } from '../utils/lisbonTime'
import Modal from './Modal'

// The nutritionist answers one pending request: who asked, for which
// service and when, then Reject or Accept. Accept arrives in F3.4.
// On success the modal closes and `onAnswered(message)` gets the toast
// text. On failure the reason stays in the modal and `onFailed()` lets the
// page refresh its list (the request may be gone or already answered).

// 404: deleted, or no longer the nutritionist's. 409 and 422 come with a
// sentence from the API ("This request was already answered.").
function failureMessage(error) {
  if (error.status === 404) return 'This request no longer exists.'
  if (error.status === 409 || error.status === 422) return error.message
  return 'Something went wrong. Please try again.'
}

function Detail({ icon: Icon, children }) {
  return (
    <p className="flex items-center gap-2 text-sm">
      <Icon
        aria-hidden="true"
        className="size-4 shrink-0 text-brand-text"
        strokeWidth={1.5}
      />
      {children}
    </p>
  )
}

function AnswerRequest({
  nutritionistId,
  request,
  titleId,
  close,
  onAnswered,
  onFailed,
}) {
  const { patient, service, starts_at: startsAt, ends_at: endsAt } = request
  const rejecting = useMutation({
    mutationFn: () => rejectAppointmentRequest(nutritionistId, request.id),
    onSuccess: () => {
      onAnswered('Request rejected')
      close()
    },
    onError: onFailed,
  })

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 id={titleId} className="pr-8 text-lg font-light text-ink">
          Answer request from{' '}
          <span className="text-brand-text">{patient.name}</span>
        </h2>
        <p className="mt-2 text-xs text-ink-muted">{patient.email}</p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">{service.name}</p>
        <Detail icon={Calendar}>{formatRequestDate(startsAt)}</Detail>
        <Detail icon={Clock}>
          {`${formatRequestTime(startsAt)} – ${formatRequestTime(endsAt)}`}
        </Detail>
      </div>

      {rejecting.error && (
        <p role="alert" className="text-xs text-red-700">
          {failureMessage(rejecting.error)}
        </p>
      )}

      {/* Reject in the app's orange, Accept in its darkest green: the
          green that keeps white text readable. */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => rejecting.mutate()}
          disabled={rejecting.isPending}
          className="h-11 rounded-card bg-accent-500 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-wait disabled:opacity-70"
        >
          {rejecting.isPending ? 'Rejecting…' : 'Reject'}
        </button>
        {/* Accepting arrives in F3.4. */}
        <button
          type="button"
          disabled
          className="h-11 rounded-card bg-brand-text text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100"
        >
          Accept
        </button>
      </div>
    </div>
  )
}

function AnswerRequestModal({ onClose, ...props }) {
  return (
    <Modal onClose={onClose}>
      {({ close, titleId }) => (
        <AnswerRequest {...props} titleId={titleId} close={close} />
      )}
    </Modal>
  )
}

export default AnswerRequestModal
