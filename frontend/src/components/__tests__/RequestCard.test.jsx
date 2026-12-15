import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { nutritionistRequests } from '../../test/server.js'
import RequestCard, { RequestCardSkeleton } from '../RequestCard'

const [request] = nutritionistRequests.appointment_requests

describe('RequestCard', () => {
  it('shows the guest initials and name, and the service', () => {
    render(<RequestCard request={request} />)

    expect(screen.getByText('RC')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Rui Costa')).toBeInTheDocument()
    expect(screen.getByText('Follow-up')).toBeInTheDocument()
  })

  it('shows the requested date and time in Lisbon', () => {
    render(<RequestCard request={request} />)

    expect(screen.getByText('21st December 2025')).toBeInTheDocument()
    expect(screen.getByText('9:30 am')).toBeInTheDocument()
  })

  it('offers Answer request, inert until answering exists', () => {
    render(<RequestCard request={request} />)

    expect(
      screen.getByRole('button', { name: 'Answer request' }),
    ).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('RequestCardSkeleton', () => {
  it('is an empty placeholder card', () => {
    render(<RequestCardSkeleton />)

    const skeleton = screen.getByTestId('request-skeleton')
    expect(skeleton).toHaveAttribute('aria-hidden', 'true')
    expect(skeleton.textContent).toBe('')
  })
})
