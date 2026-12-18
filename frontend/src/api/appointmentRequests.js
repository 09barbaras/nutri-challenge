import { queryString, withPage } from '../utils/pageParam'
import { apiGet, apiPatch, apiPost, asNutritionist } from './client.js'

// The nutritionist's pending requests that start in the future, soonest
// first, 3 per page: { nutritionist, appointment_requests, meta }. Page 1
// leaves ?page= out. Throws with status 401 for an unknown nutritionist.
export function getAppointmentRequests(nutritionistId, { page = 1 } = {}) {
  const query = queryString(withPage(new URLSearchParams(), page))
  return apiGet(
    `/api/v1/appointment_requests${query}`,
    asNutritionist(nutritionistId),
  )
}

// Rejects one of the nutritionist's pending requests and returns it. Throws
// with the status and the API's message: 404 (gone or not theirs), 409
// (already answered), 422 (expired).
export async function rejectAppointmentRequest(nutritionistId, id) {
  const { appointment_request: appointmentRequest } = await apiPatch(
    `/api/v1/appointment_requests/${id}/reject`,
    asNutritionist(nutritionistId),
  )
  return appointmentRequest
}

// Accepts one of the nutritionist's pending requests. The API rejects the
// pending requests that overlap it: returns { appointmentRequest,
// autoRejectedIds }. Throws like rejectAppointmentRequest, plus 409 "This
// time was just taken." when it overlaps an accepted request.
export async function acceptAppointmentRequest(nutritionistId, id) {
  const {
    appointment_request: appointmentRequest,
    auto_rejected_ids: autoRejectedIds,
  } = await apiPatch(
    `/api/v1/appointment_requests/${id}/accept`,
    asNutritionist(nutritionistId),
  )
  return { appointmentRequest, autoRejectedIds }
}

// Returns the created request. Throws a ValidationError on a 422, and
// with the API's message on a 409 (another request for this email at the
// same time).
export async function createAppointmentRequest({
  serviceId,
  startsAt,
  patient,
}) {
  const { appointment_request: appointmentRequest, replaced } = await apiPost(
    '/api/v1/appointment_requests',
    { service_id: serviceId, starts_at: startsAt, patient },
  )
  // replaced: the patient's earlier pending request, now cancelled, or null.
  return { appointmentRequest, replaced }
}
