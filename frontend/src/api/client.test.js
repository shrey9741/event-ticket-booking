import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch, clearToken, getToken, setToken } from './client'

const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () =>
    body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body),
})

let fetchMock

beforeEach(() => {
  localStorage.clear()
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('token helpers', () => {
  it('stores, reads and clears the token', () => {
    expect(getToken()).toBeNull()
    setToken('abc')
    expect(getToken()).toBe('abc')
    clearToken()
    expect(getToken()).toBeNull()
  })
})

describe('apiFetch', () => {
  it('sends a JSON body and returns parsed JSON', async () => {
    fetchMock.mockResolvedValue(reply(200, { ok: true }))

    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'a@b.com' },
    })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/api\/auth\/login$/)
    expect(options.method).toBe('POST')
    expect(options.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(options.body)).toEqual({ email: 'a@b.com' })
    expect(data).toEqual({ ok: true })
  })

  it('adds the Bearer token when one is stored', async () => {
    setToken('abc')
    fetchMock.mockResolvedValue(reply(200, {}))

    await apiFetch('/api/events')

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc')
  })

  it('sends no Authorization header without a token', async () => {
    fetchMock.mockResolvedValue(reply(200, {}))

    await apiFetch('/api/events')

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('throws ApiError with status and detail on failure', async () => {
    fetchMock.mockResolvedValue(reply(409, { detail: 'Event code already exists' }))

    const error = await apiFetch('/api/events', { method: 'POST', body: {} }).catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(409)
    expect(error.message).toBe('Event code already exists')
  })

  it('joins validation errors into one readable message', async () => {
    fetchMock.mockResolvedValue(
      reply(422, { detail: [{ msg: 'Field required' }, { msg: 'Value is too short' }] }),
    )

    const error = await apiFetch('/api/auth/register', { method: 'POST', body: {} }).catch(
      (e) => e,
    )

    expect(error.status).toBe(422)
    expect(error.message).toBe('Field required, Value is too short')
  })

  it('returns null for 204 responses', async () => {
    fetchMock.mockResolvedValue(reply(204))

    expect(await apiFetch('/api/events/1', { method: 'DELETE' })).toBeNull()
  })

  it('builds a query string and skips empty params', async () => {
    fetchMock.mockResolvedValue(reply(200, []))

    await apiFetch('/api/events/search', { params: { name: 'rock', venue: '' } })

    const url = fetchMock.mock.calls[0][0]
    expect(url).toContain('name=rock')
    expect(url).not.toContain('venue')
  })
})