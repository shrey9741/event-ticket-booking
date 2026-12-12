import { useEffect, useState } from 'react'
import { apiFetch } from '../api/client'
import { fromInputDateTime, toInputDateTime } from '../utils/format'
import FormField from './FormField'

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']

const BLANK = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  eventDate: '',
  ticketPrice: '',
  seats: '',
}

function toForm(event) {
  if (!event) return BLANK
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    eventDate: toInputDateTime(event.event_date),
    ticketPrice: String(event.ticket_price),
    seats: String(event.seats_available),
  }
}

/** Modal form for creating a new event, or editing an existing one when `event` is set. */
export default function EventFormDialog({ event, onClose, onSaved }) {
  const [form, setForm] = useState(() => toForm(event))
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const onKeyDown = (keyEvent) => {
      if (keyEvent.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const update = (field) => (changeEvent) =>
    setForm((current) => ({ ...current, [field]: changeEvent.target.value }))

  const categories = CATEGORIES.includes(form.category)
    ? CATEGORIES
    : [form.category, ...CATEGORIES]

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    const price = Number(form.ticketPrice)
    const seats = Number(form.seats)

    if (!form.code.trim() || !form.name.trim() || !form.venue.trim() || !form.eventDate) {
      setError('Please fill in the code, name, venue and date')
      return
    }
    if (form.ticketPrice === '' || !(price >= 0)) {
      setError('Ticket price must be 0 or more')
      return
    }
    if (form.seats === '' || !Number.isInteger(seats) || seats < 0) {
      setError('Seats must be a whole number of 0 or more')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const saved = await apiFetch(event ? `/api/events/${event.id}` : '/api/events', {
        method: event ? 'PUT' : 'POST',
        body: {
          code: form.code.trim(),
          name: form.name.trim(),
          venue: form.venue.trim(),
          category: form.category,
          event_date: fromInputDateTime(form.eventDate),
          ticket_price: price,
          seats_available: seats,
        },
      })
      onSaved(saved)
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-900/50 px-4 py-8">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2 id="event-form-title" className="text-xl font-bold text-slate-900">
          {event ? 'Edit event' : 'New event'}
        </h2>

        <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
          <FormField label="Event code" id="event-code" value={form.code} onChange={update('code')} />
          <FormField label="Name" id="event-name" value={form.name} onChange={update('name')} />
          <FormField label="Venue" id="event-venue" value={form.venue} onChange={update('venue')} />
          <div>
            <label htmlFor="event-category" className="mb-1 block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              id="event-category"
              value={form.category}
              onChange={update('category')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 capitalize text-slate-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <FormField
              label="Date and time"
              id="event-date"
              type="datetime-local"
              value={form.eventDate}
              onChange={update('eventDate')}
            />
          </div>
          <FormField
            label="Ticket price"
            id="event-price"
            type="number"
            min="0"
            value={form.ticketPrice}
            onChange={update('ticketPrice')}
          />
          <FormField
            label="Seats available"
            id="event-seats"
            type="number"
            min="0"
            step="1"
            value={form.seats}
            onChange={update('seats')}
          />

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 sm:col-span-2">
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
              {submitting ? 'Saving…' : 'Save event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}