// The appointment grid, the same rules as the API's SlotRules: weekdays,
// from today to 6 months ahead, 30-minute starts from 09:00, ending by
// 19:00, in Lisbon time.
//
// Calendar days are plain local Dates (only year, month and day matter);
// "today" and "now" are read in Lisbon, wherever the patient is.
const TIME_ZONE = 'Europe/Lisbon'
const STEP_MINUTES = 30
const OPENS_AT = 9 * 60
const CLOSES_AT = 19 * 60
const MAX_MONTHS_AHEAD = 6

const pad = (n) => String(n).padStart(2, '0')

// en-CA formats dates as YYYY-MM-DD.
const dateInLisbon = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE })
const timeInLisbon = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

// "2026-12-15": the date in Lisbon right now.
export function lisbonToday(now = new Date()) {
  return dateInLisbon.format(now)
}

function lisbonMinutesNow(now) {
  const [hours, minutes] = timeInLisbon.format(now).split(':').map(Number)
  return hours * 60 + minutes
}

// A calendar day (local Date) → "2026-12-15".
export function toDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// The first and last bookable days, as local Dates. Six months ahead
// clamps to the end of a shorter month (31 Aug → 28 Feb), like Rails.
export function bookingWindow(now = new Date()) {
  const [year, month, day] = lisbonToday(now).split('-').map(Number)
  const lastMonthDays = new Date(year, month + MAX_MONTHS_AHEAD, 0).getDate()
  return {
    first: new Date(year, month - 1, day),
    last: new Date(
      year,
      month - 1 + MAX_MONTHS_AHEAD,
      Math.min(day, lastMonthDays),
    ),
  }
}

export function isBookable(date, now = new Date()) {
  const weekday = date.getDay()
  if (weekday === 0 || weekday === 6) return false
  const { first, last } = bookingWindow(now)
  const value = toDateString(date)
  return value >= toDateString(first) && value <= toDateString(last)
}

// Start times ("09:00", "09:30"…) for a service of this length. On today's
// date, only the ones that haven't started yet.
export function timeSlots(durationMinutes, date, now = new Date()) {
  const earliest =
    date && date === lisbonToday(now) ? lisbonMinutesNow(now) + 1 : 0
  const slots = []
  for (
    let start = OPENS_AT;
    start + durationMinutes <= CLOSES_AT;
    start += STEP_MINUTES
  ) {
    if (start >= earliest) {
      slots.push(`${pad(Math.floor(start / 60))}:${pad(start % 60)}`)
    }
  }
  return slots
}
