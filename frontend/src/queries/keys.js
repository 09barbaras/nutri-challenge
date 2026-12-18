// Every query's cache key in one place. A requests page sits under its
// nutritionist's key, so invalidating that key refetches all their pages.
export const queryKeys = {
  nutritionists: (search) => ['nutritionists', search],
  nutritionistPicker: () => ['nutritionist-picker'],
  appointmentRequests: (nutritionistId) => [
    'appointment-requests',
    nutritionistId,
  ],
  appointmentRequestsPage: (nutritionistId, page) => [
    ...queryKeys.appointmentRequests(nutritionistId),
    page,
  ],
}

// Whether `key` sits under `prefix` (e.g. a page under its nutritionist).
export function isUnder(key, prefix) {
  return prefix.every((part, index) => key?.[index] === part)
}
