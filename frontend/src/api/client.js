const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const TOKEN_KEY = 'ticket_token'

/** Error thrown for any non-2xx API response. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

/** FastAPI returns `detail` as a string, or as a list of validation errors. */
function errorMessage(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((item) => item.msg).join(', ')
  return 'Something went wrong'
}

function buildQuery(params) {
  const entries = Object.entries(params).filter(([, value]) => value !== '' && value != null)
  const query = new URLSearchParams(entries).toString()
  return query ? `?${query}` : ''
}

/** Call the backend API with JSON, the stored Bearer token and consistent errors. */
export async function apiFetch(path, { method = 'GET', body, params } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const url = `${BASE_URL}${path}${params ? buildQuery(params) : ''}`
  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (response.status === 204) return null

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }
  if (!response.ok) throw new ApiError(response.status, errorMessage(data?.detail))
  return data
}