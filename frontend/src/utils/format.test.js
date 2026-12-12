import { describe, expect, it } from 'vitest'
import {
  formatEventDate,
  formatPrice,
  fromInputDateTime,
  hasStarted,
  parseEventDate,
  toInputDateTime,
} from './format'

describe('parseEventDate', () => {
  it('reads a naive API datetime as UTC', () => {
    expect(parseEventDate('2030-01-15T18:30:00').toISOString()).toBe('2030-01-15T18:30:00.000Z')
  })

  it('keeps an explicit Z', () => {
    expect(parseEventDate('2030-01-15T18:30:00Z').toISOString()).toBe('2030-01-15T18:30:00.000Z')
  })

  it('respects an explicit offset', () => {
    expect(parseEventDate('2030-01-15T18:30:00+05:30').toISOString()).toBe(
      '2030-01-15T13:00:00.000Z',
    )
  })
})

describe('hasStarted', () => {
  const now = new Date('2030-01-15T12:00:00Z')

  it('is true for an event in the past', () => {
    expect(hasStarted('2030-01-15T11:59:00', now)).toBe(true)
  })

  it('is false for a future event', () => {
    expect(hasStarted('2030-01-15T12:01:00', now)).toBe(false)
  })
})

describe('formatPrice', () => {
  it('formats rupees with Indian digit grouping', () => {
    expect(formatPrice(1499)).toContain('1,499')
    expect(formatPrice(1499)).toContain('₹')
  })
})

describe('formatEventDate', () => {
  it('returns a readable date that includes the year', () => {
    expect(formatEventDate('2030-01-15T18:30:00')).toContain('2030')
  })
})

describe('datetime-local conversion', () => {
  it('converts an API datetime to the local input format', () => {
    expect(toInputDateTime('2030-01-15T18:30:00')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })

  it('round-trips through the input format back to the API datetime', () => {
    const apiValue = '2030-01-15T18:30:00'

    expect(fromInputDateTime(toInputDateTime(apiValue))).toBe(apiValue)
  })
})