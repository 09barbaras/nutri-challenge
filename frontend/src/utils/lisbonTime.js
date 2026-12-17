// Appointment times are Lisbon wall-clock times, wherever the user is.
// The format* functions take the Intl locale (useLocale). The words and
// order around the parts ("at", "21st") are still English: per-language
// patterns come with Portuguese (F6.4).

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

// The date's parts in Lisbon, by name ({ day, month, year, hour, … }).
function lisbonParts(iso, locale, options) {
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone: TIME_ZONE,
    ...options,
  }).formatToParts(new Date(iso))
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]))
}

// "2026-12-16T10:30:00+00:00" → "Wed, 16 Dec 2026 at 10:30"
// ({ year: false } → "Wed, 16 Dec at 10:30")
export function formatLisbon(iso, locale, { year = true } = {}) {
  const parts = lisbonParts(iso, locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const date = `${parts.weekday}, ${parts.day} ${parts.month}`
  const time = `${parts.hour}:${parts.minute}`
  return year ? `${date} ${parts.year} at ${time}` : `${date} at ${time}`
}

// 1 → "st", 2 → "nd", 3 → "rd", 11–13 → "th", 21 → "st"…
function ordinalSuffix(day) {
  if (day % 100 >= 11 && day % 100 <= 13) return 'th'
  return { 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] ?? 'th'
}

// "2025-12-21T09:30:00+00:00" → "21st December 2025" (mockup 2's card)
export function formatRequestDate(iso, locale) {
  const { day, month, year } = lisbonParts(iso, locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return `${day}${ordinalSuffix(Number(day))} ${month} ${year}`
}

// "2025-12-21T09:30:00+00:00" → "9:30 am" (mockup 2's card)
export function formatRequestTime(iso, locale) {
  const { hour, minute, dayPeriod } = lisbonParts(iso, locale, {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h12',
  })
  return `${hour}:${minute} ${dayPeriod.toLowerCase()}`
}
