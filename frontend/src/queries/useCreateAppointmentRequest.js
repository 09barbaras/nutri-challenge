import { useMutation } from '@tanstack/react-query'
import { createAppointmentRequest } from '../api/appointmentRequests.js'

// Sends a patient's request. onSent gets { appointmentRequest, replaced };
// a failure stays in `error` (a ValidationError for the form's fields).
export default function useCreateAppointmentRequest(onSent) {
  return useMutation({
    mutationFn: createAppointmentRequest,
    onSuccess: (sent) => onSent(sent),
  })
}
