import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getToken, setToken } from '../api/client'
import { AuthProvider, useAuth } from './AuthContext'

const USER = { id: 1, name: 'Asha', email: 'a@b.com', role: 'user' }

const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
})

function Probe() {
  const { user, loading, login, register, logout } = useAuth()
  const [error, setError] = useState('')
  if (loading) return <p>loading</p>
  return (
    <div>
      <p data-testid="who">{user ? user.email : 'anonymous'}</p>
      <p role="alert">{error}</p>
      <button onClick={() => login('a@b.com', 'Secret123')}>login</button>
      <button onClick={() => login('a@b.com', 'bad').catch((e) => setError(e.message))}>
        bad login
      </button>
      <button onClick={() => register('Asha', 'a@b.com', 'Secret123')}>register</button>
      <button onClick={logout}>logout</button>
    </div>
  )
}

const renderProbe = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  )

let fetchMock

beforeEach(() => {
  localStorage.clear()
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AuthProvider', () => {
  it('starts anonymous when there is no stored token', async () => {
    renderProbe()

    expect(await screen.findByTestId('who')).toHaveTextContent('anonymous')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('restores the session from a stored token', async () => {
    setToken('stored')
    fetchMock.mockResolvedValueOnce(reply(200, USER))

    renderProbe()

    expect(await screen.findByText('a@b.com')).toBeInTheDocument()
  })

  it('clears an invalid stored token', async () => {
    setToken('expired')
    fetchMock.mockResolvedValueOnce(reply(401, { detail: 'Invalid or expired token' }))

    renderProbe()

    expect(await screen.findByTestId('who')).toHaveTextContent('anonymous')
    expect(getToken()).toBeNull()
  })

  it('login stores the token and loads the user', async () => {
    fetchMock
      .mockResolvedValueOnce(reply(200, { access_token: 'abc', token_type: 'bearer' }))
      .mockResolvedValueOnce(reply(200, USER))
    renderProbe()
    await screen.findByTestId('who')

    await userEvent.click(screen.getByText('login'))

    expect(await screen.findByText('a@b.com')).toBeInTheDocument()
    expect(getToken()).toBe('abc')
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/auth\/login$/)
  })

  it('login failure exposes the error and stays anonymous', async () => {
    fetchMock.mockResolvedValueOnce(reply(401, { detail: 'Invalid email or password' }))
    renderProbe()
    await screen.findByTestId('who')

    await userEvent.click(screen.getByText('bad login'))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(screen.getByTestId('who')).toHaveTextContent('anonymous')
    expect(getToken()).toBeNull()
  })

  it('register creates the account then logs in', async () => {
    fetchMock
      .mockResolvedValueOnce(reply(201, USER))
      .mockResolvedValueOnce(reply(200, { access_token: 'xyz', token_type: 'bearer' }))
      .mockResolvedValueOnce(reply(200, USER))
    renderProbe()
    await screen.findByTestId('who')

    await userEvent.click(screen.getByText('register'))

    expect(await screen.findByText('a@b.com')).toBeInTheDocument()
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/auth\/register$/)
    expect(getToken()).toBe('xyz')
  })

  it('logout clears the token and the user', async () => {
    setToken('stored')
    fetchMock.mockResolvedValueOnce(reply(200, USER))
    renderProbe()
    await screen.findByText('a@b.com')

    await userEvent.click(screen.getByText('logout'))

    expect(screen.getByTestId('who')).toHaveTextContent('anonymous')
    expect(getToken()).toBeNull()
  })
})
