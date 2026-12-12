import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '../api/client'
import EventsPage from './EventsPage'

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }))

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

beforeEach(() => {
  apiFetch.mockReset()
})

describe('EventsPage', () => {
  it('loads and shows upcoming events', async () => {
    apiFetch.mockResolvedValue([
      makeEvent(),
      makeEvent({ id: 2, code: 'EVT-2', name: 'Jazz Evening' }),
    ])
    render(<EventsPage />)

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.getByText('Jazz Evening')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/events')
  })

  it('shows an empty state when there are no events', async () => {
    apiFetch.mockResolvedValue([])
    render(<EventsPage />)

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    apiFetch.mockRejectedValue(new Error('Network down'))
    render(<EventsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
  })

  it('searches with the chosen filters', async () => {
    apiFetch
      .mockResolvedValueOnce([makeEvent({ name: 'Jazz Evening' })])
      .mockResolvedValueOnce([makeEvent({ id: 2, code: 'EVT-2', name: 'Rock Night' })])
    render(<EventsPage />)
    await screen.findByText('Jazz Evening')

    await userEvent.type(screen.getByLabelText(/event name/i), 'rock')
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'concert')
    await userEvent.type(screen.getByLabelText(/min price/i), '100')
    await userEvent.type(screen.getByLabelText(/max price/i), '500')
    fireEvent.change(screen.getByLabelText(/to date/i), { target: { value: '2030-02-01' } })
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }))

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenLastCalledWith('/api/events/search', {
      params: expect.objectContaining({
        name: 'rock',
        category: 'concert',
        min_price: '100',
        max_price: '500',
        date_to: '2030-02-01T23:59:59',
      }),
    })
  })

  it('clears the filters and reloads all events', async () => {
    apiFetch.mockResolvedValue([makeEvent()])
    render(<EventsPage />)
    await screen.findByText('Rock Night')
    await userEvent.type(screen.getByLabelText(/event name/i), 'jazz')

    await userEvent.click(screen.getByRole('button', { name: /clear/i }))

    expect(screen.getByLabelText(/event name/i)).toHaveValue('')
    await waitFor(() => expect(apiFetch).toHaveBeenLastCalledWith('/api/events'))
  })

  it('disables booking for a sold-out event', async () => {
    apiFetch.mockResolvedValue([makeEvent({ seats_available: 0 })])
    render(<EventsPage />)

    expect(await screen.findByRole('button', { name: /sold out/i })).toBeDisabled()
  })

  it('opens the booking dialog and refreshes events after booking', async () => {
    apiFetch
      .mockResolvedValueOnce([makeEvent()])
      .mockResolvedValueOnce({ id: 9, tickets: 2, total_price: 998, status: 'confirmed' })
      .mockResolvedValueOnce([makeEvent({ seats_available: 8 })])
    render(<EventsPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Book' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    const input = screen.getByLabelText(/number of tickets/i)
    await userEvent.clear(input)
    await userEvent.type(input, '2')
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument()
    expect(await screen.findByText(/8 seats left/i)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})