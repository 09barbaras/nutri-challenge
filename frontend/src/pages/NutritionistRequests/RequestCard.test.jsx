import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { nutritionistRequests } from '../../test/server.js'
import RequestCard from './RequestCard'
import RequestCardSkeleton from './RequestCardSkeleton'

const [request] = nutritionistRequests.appointment_requests

describe('RequestCard', () => {
  it('shows the patient initials and name, and the service', () => {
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

  it('hands the request over when Answer request is clicked', () => {
    const onAnswer = vi.fn()
    render(<RequestCard request={request} onAnswer={onAnswer} />)

    fireEvent.click(screen.getByRole('button', { name: 'Answer request' }))

    expect(onAnswer).toHaveBeenCalledWith(request)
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
