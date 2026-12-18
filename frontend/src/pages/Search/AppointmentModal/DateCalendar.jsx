import { DayPicker } from '@daypicker/react'
import { pt } from '@daypicker/react/locale'
import useLocale from '../../../i18n/useLocale'
import { bookingWindow, isBookable, toDateString } from '../../../utils/slots'

// An inline month calendar for the appointment day. Only bookable days
// (weekdays, today to 6 months ahead, in Lisbon) can be picked; the rest
// show greyed out. The value is a "YYYY-MM-DD" string.
//
// Styled with Tailwind through classNames, with no DayPicker stylesheet.
// Day cells carry the state classes (selected, today, disabled), so those
// style the button inside them.
const classNames = {
  root: 'relative text-ink',
  months: 'flex',
  month: 'w-full',
  month_caption: 'flex h-9 items-center px-1',
  caption_label: 'text-sm font-semibold',
  nav: 'absolute top-0 right-0 flex h-9 items-center gap-1',
  button_previous:
    'flex size-8 items-center justify-center rounded-full text-brand-text hover:bg-brand-tint aria-disabled:cursor-not-allowed aria-disabled:text-placeholder aria-disabled:hover:bg-transparent',
  button_next:
    'flex size-8 items-center justify-center rounded-full text-brand-text hover:bg-brand-tint aria-disabled:cursor-not-allowed aria-disabled:text-placeholder aria-disabled:hover:bg-transparent',
  chevron: 'size-4 fill-current',
  month_grid: 'w-full border-collapse',
  weekdays: '',
  weekday: 'h-8 text-xs font-normal text-ink-muted',
  week: '',
  day: 'p-0.5 text-center',
  day_button:
    'mx-auto flex size-9 items-center justify-center rounded-full text-sm hover:bg-brand-tint focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500',
  today: 'font-semibold text-brand-text',
  selected:
    '[&>button]:bg-brand-500 [&>button]:text-white [&>button]:hover:bg-brand-500',
  disabled:
    '[&>button]:text-placeholder [&>button]:hover:bg-transparent font-normal',
  outside: 'invisible',
}

// DayPicker's own translations (weekdays, button labels) for each Intl
// locale; English keeps DayPicker's default.
const DAY_PICKER_LOCALES = { 'pt-PT': pt }

function fromDateString(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

// `now` is passed in so the calendar and the time list agree on "today".
function DateCalendar({ value, onChange, now }) {
  const locale = useLocale()
  const { first, last } = bookingWindow(now)
  const selected = value ? fromDateString(value) : undefined

  return (
    <DayPicker
      mode="single"
      required
      selected={selected}
      onSelect={(date) => onChange(toDateString(date))}
      disabled={(date) => !isBookable(date, now)}
      today={first}
      startMonth={first}
      endMonth={last}
      defaultMonth={selected ?? first}
      weekStartsOn={1}
      locale={DAY_PICKER_LOCALES[locale]}
      // "December 2026" / "dezembro de 2026": DayPicker's Portuguese
      // caption leaves out the "de".
      formatters={{
        formatCaption: (month) =>
          new Intl.DateTimeFormat(locale, {
            month: 'long',
            year: 'numeric',
          }).format(month),
      }}
      classNames={classNames}
    />
  )
}

export default DateCalendar
