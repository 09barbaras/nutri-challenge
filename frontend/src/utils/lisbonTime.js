// Appointment times are Lisbon wall-clock times, wherever the user is.
// The format* functions take the Intl locale (useLocale): Intl gives the
// parts in that language, and each locale's pattern below puts them in
// order with its own words ("at" / "às", the English ordinal).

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

// 1 → "st", 2 → "nd", 3 → "rd", 11–13 → "th", 21 → "st"…
function ordinalSuffix(day) {
  if (day % 100 >= 11 && day % 100 <= 13) return 'th'
  return { 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] ?? 'th'
}

// "quarta-feira" → "Qua", "sábado" → "Sáb". Built from the long name:
// Intl's short one varies ("quarta" in Node, "qua." in browsers).
function shortPortugueseWeekday(iso) {
  const { weekday } = lisbonParts(iso, 'pt-PT', { weekday: 'long' })
  return weekday[0].toUpperCase() + weekday.slice(1, 3)
}

const PATTERNS = {
  'en-GB': {
    // "Wed, 16 Dec 2026 at 10:30" / "Wed, 16 Dec at 10:30"
    dateTime(iso, year) {
      const parts = lisbonParts(iso, 'en-GB', {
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
    },
    // "21st December 2025"
    requestDate(iso) {
      const { day, month, year } = lisbonParts(iso, 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
      return `${day}${ordinalSuffix(Number(day))} ${month} ${year}`
    },
    // "9:30 am"
    requestTime(iso) {
      const { hour, minute, dayPeriod } = lisbonParts(iso, 'en-GB', {
        hour: 'numeric',
        minute: '2-digit',
        hourCycle: 'h12',
      })
      return `${hour}:${minute} ${dayPeriod.toLowerCase()}`
    },
  },
  'pt-PT': {
    // "Qua, 16/12/2026 às 10:30" / "Qua, 16/12 às 10:30"
    dateTime(iso, year) {
      const parts = lisbonParts(iso, 'pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
      const day = `${parts.day}/${parts.month}`
      const date = year ? `${day}/${parts.year}` : day
      return `${shortPortugueseWeekday(iso)}, ${date} às ${parts.hour}:${parts.minute}`
    },
    // "21 de dezembro de 2025"
    requestDate(iso) {
      const { day, month, year } = lisbonParts(iso, 'pt-PT', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
      return `${day} de ${month} de ${year}`
    },
    // "09:30"
    requestTime(iso) {
      const { hour, minute } = lisbonParts(iso, 'pt-PT', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
      return `${hour}:${minute}`
    },
  },
}

// The appointment's day and time ({ year: false } leaves the year out).
export function formatLisbon(iso, locale, { year = true } = {}) {
  return PATTERNS[locale].dateTime(iso, year)
}

// The day on mockup 2's request card.
export function formatRequestDate(iso, locale) {
  return PATTERNS[locale].requestDate(iso)
}

// The time on mockup 2's request card.
export function formatRequestTime(iso, locale) {
  return PATTERNS[locale].requestTime(iso)
}
