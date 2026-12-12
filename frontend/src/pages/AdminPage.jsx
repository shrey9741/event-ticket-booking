import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../api/client'
import EventFormDialog from '../components/EventFormDialog'
import { formatEventDate, formatPrice } from '../utils/format'

const actionButton =
  'rounded-lg border px-3 py-1.5 text-sm font-medium transition'

export default function AdminPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [dialog, setDialog] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [addingId, setAddingId] = useState(null)
  const [seatsToAdd, setSeatsToAdd] = useState('')

  const load = useCallback(async () => {
    try {
      setEvents(await apiFetch('/api/events'))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const closeDialog = useCallback(() => setDialog(null), [])

  /** Run an API action, then show a notice and refresh the list (or show the error). */
  async function run(action, successMessage) {
    setNotice('')
    setError('')
    try {
      await action()
      setNotice(successMessage)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  function handleSaved() {
    setNotice(dialog.event ? 'Event updated.' : 'Event created.')
    setError('')
    setDialog(null)
    load()
  }

  async function handleDelete(eventId) {
    await run(() => apiFetch(`/api/events/${eventId}`, { method: 'DELETE' }), 'Event deleted.')
    setDeletingId(null)
  }

  async function handleAddSeats(eventId) {
    const seats = Number(seatsToAdd)
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of seats, 1 or more')
      return
    }
    await run(
      () => apiFetch(`/api/events/${eventId}/add-seats`, { method: 'POST', body: { seats } }),
      `Added ${seats} ${seats === 1 ? 'seat' : 'seats'}.`,
    )
    setAddingId(null)
    setSeatsToAdd('')
  }

  function renderActions(event) {
    if (deletingId === event.id) {
      return (
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => handleDelete(event.id)}
            className={`${actionButton} border-red-600 bg-red-600 text-white hover:bg-red-700`}
          >
            Yes, delete
          </button>
          <button
            type="button"
            onClick={() => setDeletingId(null)}
            className={`${actionButton} border-slate-300 text-slate-700 hover:bg-slate-100`}
          >
            Keep event
          </button>
        </div>
      )
    }

    if (addingId === event.id) {
      return (
        <form
          onSubmit={(submitEvent) => {
            submitEvent.preventDefault()
            handleAddSeats(event.id)
          }}
          className="flex flex-wrap items-end justify-end gap-2"
        >
          <div>
            <label htmlFor={`seats-${event.id}`} className="block text-xs font-medium text-slate-600">
              Seats to add
            </label>
            <input
              id={`seats-${event.id}`}
              type="number"
              min="1"
              step="1"
              value={seatsToAdd}
              onChange={(changeEvent) => setSeatsToAdd(changeEvent.target.value)}
              className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <button
            type="submit"
            className={`${actionButton} border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700`}
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => setAddingId(null)}
            className={`${actionButton} border-slate-300 text-slate-700 hover:bg-slate-100`}
          >
            Cancel
          </button>
        </form>
      )
    }

    return (
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          aria-label={`Add seats to ${event.name}`}
          onClick={() => {
            setAddingId(event.id)
            setSeatsToAdd('')
          }}
          className={`${actionButton} border-slate-300 text-slate-700 hover:bg-slate-100`}
        >
          Add seats
        </button>
        <button
          type="button"
          aria-label={`Edit ${event.name}`}
          onClick={() => setDialog({ event })}
          className={`${actionButton} border-indigo-300 text-indigo-700 hover:bg-indigo-50`}
        >
          Edit
        </button>
        <button
          type="button"
          aria-label={`Delete ${event.name}`}
          onClick={() => setDeletingId(event.id)}
          className={`${actionButton} border-red-300 text-red-600 hover:bg-red-50`}
        >
          Delete
        </button>
      </div>
    )
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Admin dashboard</h1>
          <p className="mt-1 text-slate-500">Manage upcoming events and their seats.</p>
        </div>
        <button
          type="button"
          onClick={() => setDialog({ event: null })}
          className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow transition hover:bg-indigo-700"
        >
          New event
        </button>
      </div>

      {notice && (
        <p role="status" className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 font-medium text-emerald-700">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-red-700">
          {error}
        </p>
      )}
      {loading && <p className="mt-8 text-center text-slate-500">Loading events…</p>}
      {!loading && !error && events.length === 0 && (
        <p className="mt-8 rounded-2xl bg-white p-10 text-center text-slate-500 ring-1 ring-slate-200">
          No upcoming events yet. Create the first one!
        </p>
      )}

      {events.length > 0 && (
        <div className="mt-8 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{event.name}</p>
                    <p className="text-xs text-slate-500">{event.code}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatEventDate(event.event_date)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatPrice(event.ticket_price)}</td>
                  <td className="px-4 py-3 text-slate-600">{event.seats_available}</td>
                  <td className="px-4 py-3">{renderActions(event)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog && (
        <EventFormDialog event={dialog.event} onClose={closeDialog} onSaved={handleSaved} />
      )}
    </section>
  )
}