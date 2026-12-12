import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../auth/AuthContext'
import { AdminRoute, ProtectedRoute } from './RouteGuards'

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }))

const renderGuard = (Guard) =>
  render(
    <MemoryRouter initialEntries={['/secret']}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/events" element={<p>events page</p>} />
        <Route
          path="/secret"
          element={
            <Guard>
              <p>secret content</p>
            </Guard>
          }
        />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  useAuth.mockReset()
})

describe('ProtectedRoute', () => {
  it('redirects anonymous visitors to the login page', async () => {
    useAuth.mockReturnValue({ user: null, loading: false })
    renderGuard(ProtectedRoute)

    expect(await screen.findByText('login page')).toBeInTheDocument()
    expect(screen.queryByText('secret content')).not.toBeInTheDocument()
  })

  it('shows a loading state while the session is restored', () => {
    useAuth.mockReturnValue({ user: null, loading: true })
    renderGuard(ProtectedRoute)

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
    expect(screen.queryByText('login page')).not.toBeInTheDocument()
  })

  it('renders the page for a logged-in user', () => {
    useAuth.mockReturnValue({ user: { role: 'user' }, loading: false })
    renderGuard(ProtectedRoute)

    expect(screen.getByText('secret content')).toBeInTheDocument()
  })
})

describe('AdminRoute', () => {
  it('redirects anonymous visitors to the login page', async () => {
    useAuth.mockReturnValue({ user: null, loading: false })
    renderGuard(AdminRoute)

    expect(await screen.findByText('login page')).toBeInTheDocument()
  })

  it('sends regular users back to events', async () => {
    useAuth.mockReturnValue({ user: { role: 'user' }, loading: false })
    renderGuard(AdminRoute)

    expect(await screen.findByText('events page')).toBeInTheDocument()
    expect(screen.queryByText('secret content')).not.toBeInTheDocument()
  })

  it('renders the page for an admin', () => {
    useAuth.mockReturnValue({ user: { role: 'admin' }, loading: false })
    renderGuard(AdminRoute)

    expect(screen.getByText('secret content')).toBeInTheDocument()
  })
})