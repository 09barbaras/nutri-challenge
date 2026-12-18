import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '../../../i18n'
import DateCalendar from './DateCalendar'

// A Thursday in December 2026, so the calendar opens on that month.
const NOW = new Date('2026-12-10T10:00:00Z')

function renderCalendar() {
  return render(<DateCalendar value="" onChange={() => {}} now={NOW} />)
}

// DayPicker hides its weekday row from screen readers (each day button
// says its full date), so it is read from the DOM.
function weekdays(container) {
  return [...container.querySelectorAll('th')].map((cell) => cell.textContent)
}

describe('DateCalendar', () => {
  afterEach(() => act(() => i18n.changeLanguage('en')))

  it('names the month and weekdays in English', () => {
    const { container } = renderCalendar()

    expect(screen.getByText('December 2026')).toBeInTheDocument()
    expect(weekdays(container)).toEqual([
      'Mo',
      'Tu',
      'We',
      'Th',
      'Fr',
      'Sa',
      'Su',
    ])
  })

  it('names the month, weekdays and buttons in Portuguese', async () => {
    await act(() => i18n.changeLanguage('pt'))
    const { container } = renderCalendar()

    expect(screen.getByText('dezembro de 2026')).toBeInTheDocument()
    expect(weekdays(container)).toEqual([
      'seg',
      'ter',
      'qua',
      'qui',
      'sex',
      'sáb',
      'dom',
    ])
    expect(
      screen.getByRole('button', { name: 'Ir para o próximo mês' }),
    ).toBeInTheDocument()
  })
})
