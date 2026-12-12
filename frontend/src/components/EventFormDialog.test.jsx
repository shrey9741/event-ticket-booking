import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '../api/client'
import EventFormDialog from './EventFormDialog'

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }))

const EXISTING = {
  id: 7,
  code: 'EVT-7',
  name: 'Old name',
  venue: 'Eden Gardens',
  category: 'sports',
  event_date: '2099-01-15T18:30:00',
  ticket_price: 350,
  seats_available: 40,
}

let onClose
let onSaved

beforeEach(() => {
  apiFetch.mockReset()
  onClose = vi.fn()
  onSaved = vi.fn()
})

async function fillForm({ price = '250', seats = '100' } = {}) {
  await userEvent.type(screen.getByLabelText(/event code/i), 'EVT-1')
  await userEvent.type(screen.getByLabelText(/^name$/i), 'Rock Night')
  await userEvent.type(screen.getByLabelText(/venue/i), 'Eden Gardens')
  await userEvent.selectOptions(screen.getByLabelText(/category/i), 'concert')
  fireEvent.change(screen.getByLabelText(/date and time/i), {
    target: { value: '2099-01-15T18:30' },
  })
  await userEvent.type(screen.getByLabelText(/ticket price/i), price)
  await userEvent.type(screen.getByLabelText(/seats available/i), seats)
}

describe('EventFormDialog', () => {
  it('creates an event and reports it', async () => {
    apiFetch.mockResolvedValue({ id: 3 })
    render(<EventFormDialog event={null} onClose={onClose} onSaved={onSaved} />)
    await fillForm()

    await userEvent.click(screen.getByRole('button', { name: /save event/i }))

    expect(apiFetch).toHaveBeenCalledWith('/api/events', {
      method: 'POST',
      body: {
        code: 'EVT-1',
        name: 'Rock Night',
        venue: 'Eden Gardens',
        category: 'concert',
        event_date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
        ticket_price: 250,
        seats_available: 100,
      },
    })
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(onSaved).toHaveBeenCalledWith({ id: 3 })
  })

  it('shows the server error and stays open', async () => {
    apiFetch.mockRejectedValue(new Error('Event code already exists'))
    render(<EventFormDialog event={null} onClose={onClose} onSaved={onSaved} />)
    await fillForm()

    await userEvent.click(screen.getByRole('button', { name: /save event/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists')
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('rejects invalid seats without calling the API', async () => {
    render(<EventFormDialog event={null} onClose={onClose} onSaved={onSaved} />)
    await fillForm({ seats: '-1' })

    await userEvent.click(screen.getByRole('button', { name: /save event/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/whole number/i)
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('prefills an existing event and saves changes with PUT', async () => {
    apiFetch.mockResolvedValue({ id: 7 })
    render(<EventFormDialog event={EXISTING} onClose={onClose} onSaved={onSaved} />)

    expect(screen.getByRole('heading', { name: /edit event/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/^name$/i)).toHaveValue('Old name')
    const name = screen.getByLabelText(/^name$/i)
    await userEvent.clear(name)
    await userEvent.type(name, 'New name')
    await userEvent.click(screen.getByRole('button', { name: /save event/i }))

    expect(apiFetch).toHaveBeenCalledWith('/api/events/7', {
      method: 'PUT',
      body: expect.objectContaining({ name: 'New name', code: 'EVT-7', ticket_price: 350 }),
    })
  })

  it('closes when Cancel is clicked', async () => {
    render(<EventFormDialog event={null} onClose={onClose} onSaved={onSaved} />)

    await userEvent.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes when Escape is pressed', async () => {
    render(<EventFormDialog event={null} onClose={onClose} onSaved={onSaved} />)

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalled()
  })
})