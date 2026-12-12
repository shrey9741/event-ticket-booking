import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../api/client'
import { formatEventDate, formatPrice } from '../utils/format'

const STATUS_STYLES = {
  confirmed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-slate-200 text-slate-600',
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmingId, setConfirmingId] = useState(null)

  const load = useCallback(async () => {
    setError('')
    try {
      setBookings(await apiFetch('/api/bookings/me'))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleCancel(bookingId) {
    setNotice('')
    try {
      await apiFetch(`/api/bookings/${bookingId}/cancel`, { method: 'POST' })
      setNotice('Booking cancelled. Your seats have been released.')
      setConfirmingId(null)
      await load()
    } catch (err) {
      setError(err.message)
      setConfirmingId(null)
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
      <p className="mt-1 text-slate-500">Your tickets, in one place.</p>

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
      {loading && <p className="mt-8 text-center text-slate-500">Loading bookings…</p>}
      {!loading && !error && bookings.length === 0 && (
        <p className="mt-8 rounded-2xl bg-white p-10 text-center text-slate-500 ring-1 ring-slate-200">
          No bookings yet. Find an event and book your first tickets!
        </p>
      )}

      <ul className="mt-8 space-y-4">
        {bookings.map((booking) => (
          <li
            key={booking.id}
            className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{booking.event.name}</h3>
                <p className="mt-1 text-sm text-slate-600">📍 {booking.event.venue}</p>
                <p className="text-sm text-slate-600">🗓 {formatEventDate(booking.event.event_date)}</p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                  STATUS_STYLES[booking.status] ?? 'bg-slate-100 text-slate-700'
                }`}
              >
                {booking.status}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="text-sm text-slate-600">
                <p>
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
                  <span className="font-bold text-slate-900">{formatPrice(booking.total_price)}</span>
                </p>
                <p className="text-xs text-slate-400">Booked {formatEventDate(booking.booked_at)}</p>
              </div>

              {booking.can_cancel &&
                (confirmingId === booking.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                    >
                      Yes, cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingId(null)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      Keep booking
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingId(booking.id)}
                    className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    Cancel booking
                  </button>
                ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}