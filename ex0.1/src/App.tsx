import { useRef, useState } from 'react'
import { AuthDialog } from './features/auth/AuthDialog'
import { authErrorMessage } from './features/auth/authService'
import { useAuth } from './features/auth/useAuth'
import './styles.css'

const sessionLabels = {
  loading: 'Checking session',
  unauthenticated: 'Signed out',
  authenticated: 'Signed in',
  'configuration-unavailable': 'Setup required',
  error: 'Unavailable',
}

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

  const user = session.status === 'authenticated' ? session.user : null
  const name = user?.displayName || user?.email || 'Campus member'

  return (
    <>
      <header className="site-header">
        <div className="shell header-content">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
            <span>Campus <strong>Connect</strong></span>
          </div>
          <span className="session-label" data-state={session.status} role="status">
            {sessionLabels[session.status]}
          </span>
        </div>
      </header>

      <main className="shell portal">
        <section className="hero" aria-labelledby="portal-title">
          <div className="hero-content">
            <h1 id="portal-title">Campus Identity<br /> Portal</h1>
            <p>Your Campus Connect account in one place.</p>
          </div>
        </section>

        <section className="account-card" aria-labelledby="account-title">
          <div className="account-intro">
            <span className="account-icon" aria-hidden="true">
              {user ? Array.from(name)[0]?.toUpperCase() : <span className="person-icon" />}
            </span>
            <div>
              <h2 id="account-title" ref={heading} tabIndex={-1}>{user ? 'Your account' : 'Campus account'}</h2>
              {session.status === 'unauthenticated' && <p>Sign in with your email or create an account to get started.</p>}
              {session.status === 'loading' && <p>Checking your session…</p>}
              {user && <p>Signed in as {name}.</p>}
            </div>
          </div>
          {user && (
            <div className="profile">
              <dl className="profile-details">
                <div><dt>Display name</dt><dd>{user.displayName || 'Not set'}</dd></div>
                <div><dt>Email address</dt><dd>{user.email || 'Not set'}</dd></div>
              </dl>
              <button className="button button-secondary" type="button" onClick={handleLogout} disabled={signingOut}>
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          )}
          <AuthDialog canOpen={session.status === 'unauthenticated'} onSuccess={(message) => {
            setNotice(message)
            setError('')
            heading.current?.focus()
          }} />
          {(session.status === 'configuration-unavailable' || session.status === 'error') &&
            <p className="feedback feedback-error" role="alert">{session.message}</p>}
          {error && <p className="feedback feedback-error" role="alert">{error}</p>}
          <p className="feedback feedback-success" role="status">{notice}</p>
        </section>
      </main>

    </>
  )
}
