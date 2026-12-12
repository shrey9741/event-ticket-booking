import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../auth/AuthContext'
import RegisterPage from './RegisterPage'

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }))

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/events" element={<p>events page</p>} />
        <Route path="/login" element={<p>login page</p>} />
      </Routes>
    </MemoryRouter>,
  )

const fillAndSubmit = async (password = 'Secret123') => {
  await userEvent.type(screen.getByLabelText(/full name/i), 'Asha')
  await userEvent.type(screen.getByLabelText(/email/i), 'a@b.com')
  await userEvent.type(screen.getByLabelText(/password/i), password)
  await userEvent.click(screen.getByRole('button', { name: /create account/i }))
}

let register

beforeEach(() => {
  register = vi.fn()
  useAuth.mockReturnValue({ user: null, register })
})

describe('RegisterPage', () => {
  it('creates the account and goes to events', async () => {
    register.mockResolvedValue()
    renderPage()

    await fillAndSubmit()

    expect(register).toHaveBeenCalledWith('Asha', 'a@b.com', 'Secret123')
    expect(await screen.findByText('events page')).toBeInTheDocument()
  })

  it('rejects a short password without calling the API', async () => {
    renderPage()

    await fillAndSubmit('short')

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8 characters/i)
    expect(register).not.toHaveBeenCalled()
  })

  it('shows the error returned by the server', async () => {
    register.mockRejectedValue(new Error('Email already registered'))
    renderPage()

    await fillAndSubmit()

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered')
  })

  it('links to the login page', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('link', { name: /log in/i }))

    expect(await screen.findByText('login page')).toBeInTheDocument()
  })
})