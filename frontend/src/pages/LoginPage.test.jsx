import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../auth/AuthContext'
import LoginPage from './LoginPage'

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }))

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/events" element={<p>events page</p>} />
        <Route path="/register" element={<p>register page</p>} />
      </Routes>
    </MemoryRouter>,
  )

const fillAndSubmit = async () => {
  await userEvent.type(screen.getByLabelText(/email/i), 'a@b.com')
  await userEvent.type(screen.getByLabelText(/password/i), 'Secret123')
  await userEvent.click(screen.getByRole('button', { name: /log in/i }))
}

let login

beforeEach(() => {
  login = vi.fn()
  useAuth.mockReturnValue({ user: null, login })
})

describe('LoginPage', () => {
  it('submits the credentials and goes to events', async () => {
    login.mockResolvedValue()
    renderPage()

    await fillAndSubmit()

    expect(login).toHaveBeenCalledWith('a@b.com', 'Secret123')
    expect(await screen.findByText('events page')).toBeInTheDocument()
  })

  it('shows the error when login fails', async () => {
    login.mockRejectedValue(new Error('Invalid email or password'))
    renderPage()

    await fillAndSubmit()

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(screen.queryByText('events page')).not.toBeInTheDocument()
  })

  it('links to the register page', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('link', { name: /create an account/i }))

    expect(await screen.findByText('register page')).toBeInTheDocument()
  })

  it('redirects to events when already logged in', async () => {
    useAuth.mockReturnValue({ user: { id: 1 }, login })
    renderPage()

    expect(await screen.findByText('events page')).toBeInTheDocument()
  })
})