import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../auth/AuthContext'
import Navbar from './Navbar'

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }))

const renderNavbar = () =>
  render(
    <MemoryRouter>
      <Navbar />
    </MemoryRouter>,
  )

beforeEach(() => {
  useAuth.mockReset()
})

describe('Navbar', () => {
  it('offers login and sign up to anonymous visitors', () => {
    useAuth.mockReturnValue({ user: null, logout: vi.fn() })
    renderNavbar()

    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign up' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'My Bookings' })).not.toBeInTheDocument()
  })

  it('shows events, bookings and logout for a user, but no admin link', () => {
    useAuth.mockReturnValue({ user: { name: 'Asha', role: 'user' }, logout: vi.fn() })
    renderNavbar()

    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument()
    expect(screen.getByText('Asha')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('shows the admin link for admins', () => {
    useAuth.mockReturnValue({ user: { name: 'Boss', role: 'admin' }, logout: vi.fn() })
    renderNavbar()

    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
  })

  it('logs out when the button is clicked', async () => {
    const logout = vi.fn()
    useAuth.mockReturnValue({ user: { name: 'Asha', role: 'user' }, logout })
    renderNavbar()

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(logout).toHaveBeenCalledTimes(1)
  })
})