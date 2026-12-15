// The appointment time grid, the same rules as the API's SlotRules:
// 30-minute steps from 09:00, and the appointment must end by 19:00.
const STEP_MINUTES = 30
const OPENS_AT = 9 * 60
const CLOSES_AT = 19 * 60

const pad = (n) => String(n).padStart(2, '0')

// Start times ("09:00", "09:30"…) for a service of this length.
export function timeSlots(durationMinutes) {
  const slots = []
  for (
    let start = OPENS_AT;
    start + durationMinutes <= CLOSES_AT;
    start += STEP_MINUTES
  ) {
    slots.push(`${pad(Math.floor(start / 60))}:${pad(start % 60)}`)
  }
  return slots
}
