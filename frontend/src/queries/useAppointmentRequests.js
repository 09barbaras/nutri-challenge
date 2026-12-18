import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getAppointmentRequests } from '../api/appointmentRequests.js'
import { hasStatus } from '../api/errors.js'
import { isUnder, queryKeys } from './keys'

// One page of a nutritionist's pending requests. The current page stays
// (isPlaceholderData) while the next one loads, but only for the same
// nutritionist: another one starts from nothing.
// `refresh` refetches every page of their list, so an answered request
// leaves and the pages after it shift. `isUnauthorized`: the API answered
// 401, as if no one were logged in (the id is no nutritionist).
export default function useAppointmentRequests(nutritionistId, page) {
  const queryClient = useQueryClient()
  const ownKey = queryKeys.appointmentRequests(nutritionistId)
  const query = useQuery({
    queryKey: queryKeys.appointmentRequestsPage(nutritionistId, page),
    queryFn: () => getAppointmentRequests(nutritionistId, { page }),
    placeholderData: (previous, previousQuery) =>
      isUnder(previousQuery?.queryKey, ownKey) ? previous : undefined,
  })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ownKey })

  return { ...query, refresh, isUnauthorized: hasStatus(query.error, 401) }
}
