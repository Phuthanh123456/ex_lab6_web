// @vitest-environment jsdom
import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { AuthProvider } from './AuthProvider'
import { observeAuth } from './authService'
import type { User } from './authTypes'
import { useAuth } from './useAuth'

vi.mock('../../lib/firebase', () => ({ firebaseAuth: { status: 'ready', auth: {} } }))
vi.mock('./authService', () => ({ observeAuth: vi.fn() }))

afterEach(() => vi.unstubAllGlobals())

it('maintains one observer across input edits and cleans up in StrictMode', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const listeners = new Set<(user: User | null) => void>()
  const unsubscribe = vi.fn((listener) => listeners.delete(listener))
  vi.mocked(observeAuth).mockImplementation((_auth, listener) => {
    listeners.add(listener)
    return () => { unsubscribe(listener) }
  })

  function Probe({ email }: { email: string }) {
    const { session } = useAuth()
    return <output>{session.status} {email}</output>
  }

  const container = document.createElement('div')
  const root = createRoot(container)
  const render = (email: string) => act(() => root.render(
    <StrictMode><AuthProvider><Probe email={email} /></AuthProvider></StrictMode>,
  ))
  try {
    await render('')
    expect(container.textContent).toContain('loading')
    expect(observeAuth).toHaveBeenCalledTimes(2)
    expect(unsubscribe).toHaveBeenCalledTimes(1)
    expect(listeners.size).toBe(1)

    await act(() => listeners.forEach((listener) => listener(null)))
    expect(container.textContent).toContain('unauthenticated')
    for (const email of ['s', 'st', 'student@example.test']) await render(email)
    expect(observeAuth).toHaveBeenCalledTimes(2)

    await act(() => listeners.forEach((listener) => listener({
      uid: 'fixture', email: 'student@example.test', displayName: null,
    })))
    expect(container.textContent).toMatch(/^authenticated /)
  } finally {
    await act(() => root.unmount())
  }
  expect(unsubscribe).toHaveBeenCalledTimes(2)
  expect(listeners.size).toBe(0)
})
