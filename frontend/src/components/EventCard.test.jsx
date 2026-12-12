import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import EventCard from './EventCard'

const makeEvent = (overrides = {}) => ({
  id: 1,
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'Eden Gardens',
  category: 'concert',
  event_date: '2099-01-15T18:30:00',
  ticket_price: 499,
  seats_available: 10,
  ...overrides,
})

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent()} onBook={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.getByText(/Eden Gardens/)).toBeInTheDocument()
    expect(screen.getByText('concert')).toBeInTheDocument()
    expect(screen.getByText('₹499')).toBeInTheDocument()
    expect(screen.getByText(/10 seats left/i)).toBeInTheDocument()
  })

  it('lets the user start a booking', async () => {
    const onBook = vi.fn()
    const event = makeEvent()
    render(<EventCard event={event} onBook={onBook} />)

    await userEvent.click(screen.getByRole('button', { name: 'Book' }))

    expect(onBook).toHaveBeenCalledWith(event)
  })

  it('disables booking when sold out', () => {
    render(<EventCard event={makeEvent({ seats_available: 0 })} onBook={vi.fn()} />)

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled()
  })

  it('disables booking once the event has started', () => {
    render(
      <EventCard event={makeEvent({ event_date: '2000-01-01T10:00:00' })} onBook={vi.fn()} />,
    )

    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled()
  })
})