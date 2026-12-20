import { useRef, useState } from 'react'
import { AuthDialog } from './features/auth/AuthDialog'
import { authErrorMessage } from './features/auth/authService'
import { useAuth } from './features/auth/useAuth'

export function App() {
  const { session, logout } = useAuth()
  const heading = useRef<HTMLHeadingElement>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  async function handleLogout() {
    setSigningOut(true)
    setError('')
    setNotice('')
    try {
      await logout()
      setNotice('Signed out.')
      heading.current?.focus()
    } catch (cause) {
      setError(authErrorMessage(cause, 'Could not sign out. Try again.'))
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main>
      <h1 ref={heading} tabIndex={-1}>Campus Identity Portal</h1>
      <p role="status">{notice}</p>
      {error && <p role="alert">{error}</p>}
      {session.status === 'loading' && <p role="status">Checking your session…</p>}
      {(session.status === 'configuration-unavailable' || session.status === 'error') &&
        <p role="alert">{session.message}</p>}
      {session.status === 'authenticated' && (
        <>
          <p>Signed in as {session.user.displayName || session.user.email || session.user.uid}.</p>
          <button type="button" onClick={handleLogout} disabled={signingOut}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </>
      )}
      <AuthDialog canOpen={session.status === 'unauthenticated'} onSuccess={(message) => {
        setNotice(message)
        setError('')
        heading.current?.focus()
      }} />
    </main>
  )
}
