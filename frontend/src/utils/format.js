const ZONE_SUFFIX = /(Z|[+-]\d{2}:?\d{2})$/

/** The API sends naive UTC datetimes ("2030-01-15T18:30:00"); make JS read them as UTC. */
export function parseEventDate(value) {
  return new Date(ZONE_SUFFIX.test(value) ? value : `${value}Z`)
}

/** True once the event's start time has passed. */
export function hasStarted(value, now = new Date()) {
  return parseEventDate(value) <= now
}

/** Human-readable date and time in the viewer's local timezone. */
export function formatEventDate(value) {
  return parseEventDate(value).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const priceFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export const formatPrice = (amount) => priceFormat.format(amount)

const pad = (number) => String(number).padStart(2, '0')

/** API datetime (UTC) -> value for an <input type="datetime-local"> in local time. */
export function toInputDateTime(value) {
  const date = parseEventDate(value)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** <input type="datetime-local"> value (local time) -> naive UTC datetime for the API. */
export function fromInputDateTime(local) {
  return new Date(local).toISOString().slice(0, 19)
}