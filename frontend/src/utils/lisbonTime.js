// Appointment times are Lisbon wall-clock times, wherever the guest is.

const TIME_ZONE = 'Europe/Lisbon'

// "GMT", "GMT+01:00" → "+00:00", "+01:00"
function lisbonOffset(instant) {
  const name = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    timeZoneName: 'longOffset',
  })
    .formatToParts(instant)
    .find((part) => part.type === 'timeZoneName').value
  return name === 'GMT' ? '+00:00' : name.slice(3)
}

// "2026-12-16" + "10:30" → "2026-12-16T10:30:00+00:00" (null if either is
// missing). The offset is read at that moment, so summer time is right.
export function toLisbonIso(date, time) {
  if (!date || !time) return null
  const instant = new Date(`${date}T${time}:00Z`)
  return `${date}T${time}:00${lisbonOffset(instant)}`
}

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

// "2026-12-16T10:30:00+00:00" → "Wed, 16 Dec 2026 at 10:30"
// ({ year: false } → "Wed, 16 Dec at 10:30")
export function formatLisbon(iso, { year = true } = {}) {
  const parts = Object.fromEntries(
    formatter
      .formatToParts(new Date(iso))
      .map(({ type, value }) => [type, value]),
  )
  const date = `${parts.weekday}, ${parts.day} ${parts.month}`
  const time = `${parts.hour}:${parts.minute}`
  return year ? `${date} ${parts.year} at ${time}` : `${date} at ${time}`
}
