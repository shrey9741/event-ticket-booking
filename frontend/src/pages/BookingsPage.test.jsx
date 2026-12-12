import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '../api/client'
import BookingsPage from './BookingsPage'

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }))

const makeBooking = (overrides = {}) => ({
  id: 5,
  user_id: 1,
  event_id: 1,
  tickets: 2,
  total_price: 998,
  booked_at: '2026-12-13T10:00:00',
  status: 'confirmed',
  can_cancel: true,
  event: {
    id: 1,
    code: 'EVT-1',
    name: 'Rock Night',
    venue: 'Eden Gardens',
    category: 'concert',
    event_date: '2099-01-15T18:30:00',
    ticket_price: 499,
    seats_available: 10,
  },
  ...overrides,
})

beforeEach(() => {
  apiFetch.mockReset()
})

describe('BookingsPage', () => {
  it('shows the booking details', async () => {
    apiFetch.mockResolvedValue([makeBooking()])
    render(<BookingsPage />)

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument()
    expect(screen.getByText('₹998')).toBeInTheDocument()
    expect(screen.getByText('confirmed')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/bookings/me')
  })

  it('shows an empty state when there are no bookings', async () => {
    apiFetch.mockResolvedValue([])
    render(<BookingsPage />)

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    apiFetch.mockRejectedValue(new Error('Network down'))
    render(<BookingsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
  })

  it('offers cancel only for bookings that can still be cancelled', async () => {
    apiFetch.mockResolvedValue([
      makeBooking({ id: 1, can_cancel: true }),
      makeBooking({ id: 2, can_cancel: false }),
      makeBooking({ id: 3, status: 'cancelled', can_cancel: false }),
    ])
    render(<BookingsPage />)

    await screen.findAllByText('Rock Night')

    expect(screen.getAllByRole('button', { name: /cancel booking/i })).toHaveLength(1)
    expect(screen.getByText('cancelled')).toBeInTheDocument()
  })

  it('cancels a booking after confirmation and refreshes the list', async () => {
    apiFetch
      .mockResolvedValueOnce([makeBooking()])
      .mockResolvedValueOnce(makeBooking({ status: 'cancelled', can_cancel: false }))
      .mockResolvedValueOnce([makeBooking({ status: 'cancelled', can_cancel: false })])
    render(<BookingsPage />)

    await userEvent.click(await screen.findByRole('button', { name: /cancel booking/i }))
    await userEvent.click(screen.getByRole('button', { name: /yes, cancel/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/booking cancelled/i)
    expect(apiFetch).toHaveBeenCalledWith('/api/bookings/5/cancel', { method: 'POST' })
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument()
  })

  it('keeps the booking when the user changes their mind', async () => {
    apiFetch.mockResolvedValue([makeBooking()])
    render(<BookingsPage />)

    await userEvent.click(await screen.findByRole('button', { name: /cancel booking/i }))
    await userEvent.click(screen.getByRole('button', { name: /keep booking/i }))

    expect(apiFetch).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: /cancel booking/i })).toBeInTheDocument()
  })

  it('shows the server error when cancelling fails', async () => {
    apiFetch
      .mockResolvedValueOnce([makeBooking()])
      .mockRejectedValueOnce(new Error('Event has already started'))
    render(<BookingsPage />)

    await userEvent.click(await screen.findByRole('button', { name: /cancel booking/i }))
    await userEvent.click(screen.getByRole('button', { name: /yes, cancel/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Event has already started')
  })
})