import { formatEventDate, formatPrice, hasStarted } from '../utils/format'

const CATEGORY_STYLES = {
  concert: 'bg-pink-100 text-pink-700',
  conference: 'bg-sky-100 text-sky-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-amber-100 text-amber-700',
}

const LOW_SEATS = 10

function seatsLabel(seats) {
  if (seats <= 0) return 'No seats left'
  return `${seats} ${seats === 1 ? 'seat' : 'seats'} left`
}

/** One event in the dashboard grid, with a Book button that respects availability. */
export default function EventCard({ event, onBook }) {
  const soldOut = event.seats_available <= 0
  const started = hasStarted(event.event_date)
  const unavailable = soldOut || started
  const label = started ? 'Event started' : soldOut ? 'Sold out' : 'Book'

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="h-2 bg-gradient-to-r from-indigo-500 to-violet-500" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <span
          className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
            CATEGORY_STYLES[event.category] ?? 'bg-slate-100 text-slate-700'
          }`}
        >
          {event.category}
        </span>
        <h3 className="text-lg font-bold leading-snug text-slate-900">{event.name}</h3>
        <p className="text-sm text-slate-600">📍 {event.venue}</p>
        <p className="text-sm text-slate-600">🗓 {formatEventDate(event.event_date)}</p>
        <p
          className={`text-sm font-medium ${
            soldOut || event.seats_available <= LOW_SEATS ? 'text-amber-600' : 'text-emerald-600'
          }`}
        >
          {seatsLabel(event.seats_available)}
        </p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-xl font-extrabold text-slate-900">
            {formatPrice(event.ticket_price)}
          </span>
          <button
            type="button"
            disabled={unavailable}
            onClick={() => onBook(event)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
          >
            {label}
          </button>
        </div>
      </div>
    </article>
  )
}