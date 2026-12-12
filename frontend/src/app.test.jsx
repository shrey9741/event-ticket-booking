import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { useAuth } from './auth/AuthContext'

vi.mock('./auth/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('./api/client', () => ({ apiFetch: vi.fn().mockResolvedValue([]) }))

const renderApp = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

describe('App routing', () => {
  it('sends anonymous visitors to the login page', async () => {
    useAuth.mockReturnValue({ user: null, loading: false, login: vi.fn(), logout: vi.fn() })
    renderApp('/events')

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
  })

  it('shows events to a logged-in user', async () => {
    useAuth.mockReturnValue({
      user: { name: 'Asha', role: 'user' },
      loading: false,
      logout: vi.fn(),
    })
    renderApp('/')

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument()
  })
})