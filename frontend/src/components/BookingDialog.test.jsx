import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '../api/client'
import BookingDialog from './BookingDialog'

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }))

const EVENT = {
  id: 1,
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'Eden Gardens',
  category: 'concert',
  event_date: '2099-01-15T18:30:00',
  ticket_price: 250,
  seats_available: 3,
}

let onClose
let onBooked

beforeEach(() => {
  apiFetch.mockReset()
  onClose = vi.fn()
  onBooked = vi.fn()
})

const renderDialog = () =>
  render(<BookingDialog event={EVENT} onClose={onClose} onBooked={onBooked} />)

const setTickets = async (value) => {
  const input = screen.getByLabelText(/number of tickets/i)
  await userEvent.clear(input)
  await userEvent.type(input, value)
}

describe('BookingDialog', () => {
  it('shows the event and the total for one ticket', () => {
    renderDialog()

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /rock night/i })).toBeInTheDocument()
    expect(screen.getByTestId('total')).toHaveTextContent('₹250')
  })

  it('updates the total when the ticket count changes', async () => {
    renderDialog()

    await setTickets('2')

    expect(screen.getByTestId('total')).toHaveTextContent('₹500')
  })

  it('books the tickets and reports the booking', async () => {
    apiFetch.mockResolvedValue({ id: 9, tickets: 2 })
    renderDialog()
    await setTickets('2')

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    await waitFor(() => expect(onBooked).toHaveBeenCalledWith({ id: 9, tickets: 2 }))
    expect(apiFetch).toHaveBeenCalledWith('/api/events/1/book', {
      method: 'POST',
      body: { tickets: 2 },
    })
  })

  it('shows the server error and stays open', async () => {
    apiFetch.mockRejectedValue(new Error('Not enough seats available'))
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats available')
    expect(onBooked).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('rejects more tickets than are available without calling the API', async () => {
    renderDialog()
    await setTickets('5')

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/between 1 and 3/i)
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('rejects zero tickets without calling the API', async () => {
    renderDialog()
    await setTickets('0')

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('closes when Cancel is clicked', async () => {
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes when Escape is pressed', async () => {
    renderDialog()

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalled()
  })
})