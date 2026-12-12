
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '../api/client'
import AdminPage from './AdminPage'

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

describe('AdminPage', () => {
  it('lists upcoming events with their details', async () => {
    apiFetch.mockResolvedValue([makeEvent()])
    render(<AdminPage />)

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.getByText('EVT-1')).toBeInTheDocument()
    expect(screen.getByText('₹499')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/events')
  })

  it('shows an empty state', async () => {
    apiFetch.mockResolvedValue([])
    render(<AdminPage />)

    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    apiFetch.mockRejectedValue(new Error('Network down'))
    render(<AdminPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
  })

  it('opens the new event form', async () => {
    apiFetch.mockResolvedValue([])
    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: /new event/i }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /new event/i })).toBeInTheDocument()
  })

  it('creates an event and refreshes the list', async () => {
    apiFetch
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(makeEvent())
      .mockResolvedValueOnce([makeEvent()])
    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: /new event/i }))
    await userEvent.type(screen.getByLabelText(/event code/i), 'EVT-1')
    await userEvent.type(screen.getByLabelText(/^name$/i), 'Rock Night')
    await userEvent.type(screen.getByLabelText(/venue/i), 'Eden Gardens')
    fireEvent.change(screen.getByLabelText(/date and time/i), {
      target: { value: '2099-01-15T18:30' },
    })
    await userEvent.type(screen.getByLabelText(/ticket price/i), '499')
    await userEvent.type(screen.getByLabelText(/seats available/i), '10')
    await userEvent.click(screen.getByRole('button', { name: /save event/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/event created/i)
    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('/api/events', {
      method: 'POST',
      body: expect.objectContaining({ code: 'EVT-1', ticket_price: 499, seats_available: 10 }),
    })
  })

  it('opens the edit form prefilled with the event', async () => {
    apiFetch.mockResolvedValue([makeEvent()])
    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: /^edit/i }))

    expect(screen.getByRole('heading', { name: /edit event/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/^name$/i)).toHaveValue('Rock Night')
  })

  it('deletes an event after confirmation', async () => {
    apiFetch
      .mockResolvedValueOnce([makeEvent()])
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce([])
    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: /^delete/i }))
    await userEvent.click(screen.getByRole('button', { name: /yes, delete/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/event deleted/i)
    expect(apiFetch).toHaveBeenCalledWith('/api/events/1', { method: 'DELETE' })
  })

  it('keeps the event when deletion is not confirmed', async () => {
    apiFetch.mockResolvedValue([makeEvent()])
    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: /^delete/i }))
    await userEvent.click(screen.getByRole('button', { name: /keep event/i }))

    expect(apiFetch).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: /^delete/i })).toBeInTheDocument()
  })

  it('shows the server error when deletion is blocked', async () => {
    apiFetch
      .mockResolvedValueOnce([makeEvent()])
      .mockRejectedValueOnce(new Error('Event has bookings and cannot be deleted'))
    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: /^delete/i }))
    await userEvent.click(screen.getByRole('button', { name: /yes, delete/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/has bookings/i)
  })

  it('adds seats to an event', async () => {
    apiFetch
      .mockResolvedValueOnce([makeEvent()])
      .mockResolvedValueOnce(makeEvent({ seats_available: 15 }))
      .mockResolvedValueOnce([makeEvent({ seats_available: 15 })])
    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: /add seats/i }))
    await userEvent.type(screen.getByLabelText(/seats to add/i), '5')
    await userEvent.click(screen.getByRole('button', { name: /^add$/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/added 5 seats/i)
    expect(apiFetch).toHaveBeenCalledWith('/api/events/1/add-seats', {
      method: 'POST',
      body: { seats: 5 },
    })
  })
})