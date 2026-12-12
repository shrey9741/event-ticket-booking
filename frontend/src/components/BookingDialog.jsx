import { useEffect, useState } from 'react'
import { apiFetch } from '../api/client'
import { formatEventDate, formatPrice } from '../utils/format'

/** Modal for choosing how many tickets to book for an event. */
export default function BookingDialog({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState('1')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const onKeyDown = (keyEvent) => {
      if (keyEvent.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const count = Number(tickets)
  const valid = Number.isInteger(count) && count >= 1 && count <= event.seats_available
  const total = valid ? event.ticket_price * count : 0

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (!valid) {
      setError(`Enter a whole number of tickets between 1 and ${event.seats_available}`)
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const booking = await apiFetch(`/api/events/${event.id}/book`, {
        method: 'POST',
        body: { tickets: count },
      })
      onBooked(booking)
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2 id="booking-title" className="text-xl font-bold text-slate-900">
          Book {event.name}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          📍 {event.venue} · 🗓 {formatEventDate(event.event_date)}
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="ticket-count" className="mb-1 block text-sm font-medium text-slate-700">
              Number of tickets
            </label>
            <input
              id="ticket-count"
              type="number"
              min="1"
              max={event.seats_available}
              step="1"
              autoFocus
              value={tickets}
              onChange={(changeEvent) => setTickets(changeEvent.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
            <p className="mt-1 text-xs text-slate-500">{event.seats_available} seats available</p>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
            <span className="text-sm text-slate-600">Total</span>
            <span data-testid="total" className="text-xl font-extrabold text-slate-900">
              {formatPrice(total)}
            </span>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}