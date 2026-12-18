import { useCallback, useEffect, useRef, useState } from 'react'
import { apiFetch } from '../api/client'
import BookingDialog from '../components/BookingDialog'
import EventCard from '../components/EventCard'
import FormField from '../components/FormField'
import { formatPrice } from '../utils/format'

const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  dateFrom: '',
  dateTo: '',
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']

/** Map the form state to the search endpoint's query parameters. */
function toParams(filters) {
  return {
    name: filters.name.trim(),
    venue: filters.venue.trim(),
    category: filters.category,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
    date_from: filters.dateFrom ? `${filters.dateFrom}T00:00:00` : '',
    date_to: filters.dateTo ? `${filters.dateTo}T23:59:59` : '',
  }
}

export default function EventsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bookingEvent, setBookingEvent] = useState(null)
  const [notice, setNotice] = useState('')
  const latestRequest = useRef(0)

  const load = useCallback(async (activeFilters) => {
    const requestId = ++latestRequest.current
    const params = toParams(activeFilters)
    const searching = Object.values(params).some((value) => value !== '')
    setLoading(true)
    setError('')
    try {
      const data = searching
        ? await apiFetch('/api/events/search', { params })
        : await apiFetch('/api/events')
      if (requestId === latestRequest.current) setEvents(data)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err.message)
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(EMPTY_FILTERS)
  }, [load])

  const update = (field) => (event) =>
    setFilters((current) => ({ ...current, [field]: event.target.value }))

  function handleSubmit(event) {
    event.preventDefault()
    load(filters)
  }

  function handleClear() {
    setFilters(EMPTY_FILTERS)
    load(EMPTY_FILTERS)
  }

  function handleBook(event) {
    setNotice('')
    setBookingEvent(event)
  }

  const closeDialog = useCallback(() => setBookingEvent(null), [])

  function handleBooked(booking) {
    const noun = booking.tickets === 1 ? 'ticket' : 'tickets'
    setNotice(
      `Booking confirmed! ${booking.tickets} ${noun} for ${bookingEvent.name} — total ${formatPrice(booking.total_price)}.`,
    )
    setBookingEvent(null)
    load(filters)
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Upcoming events</h1>
      <p className="mt-1 text-slate-500">Find something great and book in a few clicks.</p>

      {notice && (
        <p
          role="status"
          className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 font-medium text-emerald-700"
        >
          {notice}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-6 grid gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4"
      >
        <FormField label="Event name" id="filter-name" value={filters.name} onChange={update('name')} />
        <FormField label="Venue" id="filter-venue" value={filters.venue} onChange={update('venue')} />
        <div>
          <label htmlFor="filter-category" className="mb-1 block text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={update('category')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 capitalize text-slate-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <FormField
          label="Min price"
          id="filter-min-price"
          type="number"
          min="0"
          value={filters.minPrice}
          onChange={update('minPrice')}
        />
        <FormField
          label="Max price"
          id="filter-max-price"
          type="number"
          min="0"
          value={filters.maxPrice}
          onChange={update('maxPrice')}
        />
        <FormField
          label="From date"
          id="filter-date-from"
          type="date"
          value={filters.dateFrom}
          onChange={update('dateFrom')}
        />
        <FormField
          label="To date"
          id="filter-date-to"
          type="date"
          value={filters.dateTo}
          onChange={update('dateTo')}
        />
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow transition hover:bg-indigo-700"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Clear
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-red-700">
          {error}
        </p>
      )}
      {loading && <p className="mt-8 text-center text-slate-500">Loading events…</p>}
      {!loading && !error && events.length === 0 && (
        <p className="mt-8 rounded-2xl bg-white p-10 text-center text-slate-500 ring-1 ring-slate-200">
          No events found. Try changing your filters.
        </p>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {!loading &&
          events.map((event) => <EventCard key={event.id} event={event} onBook={handleBook} />)}
      </div>

      



      
      {bookingEvent && (
        <BookingDialog event={bookingEvent} onClose={closeDialog} onBooked={handleBooked} />
      )}
    </section>
  )
}