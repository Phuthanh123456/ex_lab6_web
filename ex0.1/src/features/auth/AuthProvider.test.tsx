// @vitest-environment jsdom
import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { AuthProvider } from './AuthProvider'
import { AuthDialog } from './AuthDialog'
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

  function Probe() {
    const { session } = useAuth()
    return (
      <>
        <output>{session.status}</output>
        <AuthDialog canOpen={session.status === 'unauthenticated'} onSuccess={() => {}} />
      </>
    )
  }

  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(() => root.render(<StrictMode><AuthProvider><Probe /></AuthProvider></StrictMode>))
    expect(container.querySelector('output')?.textContent).toBe('loading')
    expect(observeAuth).toHaveBeenCalledTimes(2)
    expect(unsubscribe).toHaveBeenCalledTimes(1)
    expect(listeners.size).toBe(1)

    await act(() => listeners.forEach((listener) => listener(null)))
    expect(container.querySelector('output')?.textContent).toBe('unauthenticated')
    const dialog = container.querySelector('dialog')
    if (!dialog) throw new Error('Expected a login dialog.')
    // jsdom lacks the native modal API. Playwright verifies real dialog behavior.
    dialog.showModal = () => { dialog.open = true }
    const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')
    await act(() => trigger?.click())
    const emailInput = container.querySelector<HTMLInputElement>('input[name="email"]')
    const passwordInput = container.querySelector<HTMLInputElement>('input[name="password"]')
    if (!emailInput || !passwordInput) throw new Error('Expected login inputs.')
    for (const value of ['s', 'st', 'student@']) {
      await act(() => {
        emailInput.value = value
        passwordInput.value = value
        emailInput.dispatchEvent(new Event('input', { bubbles: true }))
        passwordInput.dispatchEvent(new Event('input', { bubbles: true }))
      })
    }
    await act(() => container.querySelector('form')?.requestSubmit())
    expect(emailInput.getAttribute('aria-invalid')).toBe('true')
    expect(observeAuth).toHaveBeenCalledTimes(2)
    expect(listeners.size).toBe(1)

    await act(() => listeners.forEach((listener) => listener({
      uid: 'fixture', email: 'student@example.test', displayName: null,
    })))
    expect(container.querySelector('output')?.textContent).toBe('authenticated')
  } finally {
    await act(() => root.unmount())
    container.remove()
  }
  expect(unsubscribe).toHaveBeenCalledTimes(2)
  expect(listeners.size).toBe(0)
})
