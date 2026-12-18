import { useMutation } from '@tanstack/react-query'
import {
  acceptAppointmentRequest,
  rejectAppointmentRequest,
} from '../api/appointmentRequests.js'

// Reject or accept one pending request. Only one answer at a time:
// `inFlight` names the one being sent ('reject' or 'accept', else null),
// and trying one clears the other's failure, so `error` is the latest.
// onAccepted gets { appointmentRequest, autoRejectedIds }; onFailed lets
// the page refresh (the request may be gone or already answered).
export default function useAnswerRequest(
  nutritionistId,
  requestId,
  { onRejected, onAccepted, onFailed },
) {
  const rejecting = useMutation({
    mutationFn: () => rejectAppointmentRequest(nutritionistId, requestId),
    onSuccess: () => onRejected(),
    onError: () => onFailed(),
  })
  const accepting = useMutation({
    mutationFn: () => acceptAppointmentRequest(nutritionistId, requestId),
    onSuccess: (accepted) => onAccepted(accepted),
    onError: () => onFailed(),
  })

  let inFlight = null
  if (rejecting.isPending) inFlight = 'reject'
  if (accepting.isPending) inFlight = 'accept'

  return {
    inFlight,
    error: accepting.error ?? rejecting.error,
    reject: () => {
      accepting.reset()
      rejecting.mutate()
    },
    accept: () => {
      rejecting.reset()
      accepting.mutate()
    },
  }
}
