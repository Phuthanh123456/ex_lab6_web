import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { GraduationCap, LockKeyhole, LogOut } from 'lucide-react'
import { login, logout, useSession } from './auth'
import { isEmulator } from './firebase'
import { MediaComposer } from './MediaComposer'

const sessionLabels = {
  'signed-in': 'Signed in',
  'signed-out': 'Signed out',
  loading: 'Checking session…',
  unavailable: 'Setup required',
}

function Login() {
  const id = useId()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    const email = form.get('email')
    const password = form.get('password')
    if (typeof email !== 'string' || typeof password !== 'string') return
    setPending(true)
    setError('')
    try {
      await login(email, password)
    } catch {
      setError('Sign-in failed. Check your email and password or try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="panel login" aria-labelledby={`${id}-title`}>
      <LockKeyhole className="placeholder-icon" size={24} aria-hidden="true" />
      <h2 id={`${id}-title`}>Sign in to publish</h2>
      <form onSubmit={submit}>
        <label htmlFor={`${id}-email`}>Email address</label>
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" required readOnly={pending} />
        <label htmlFor={`${id}-password`}>Password</label>
        <input id={`${id}-password`} name="password" type="password" autoComplete="current-password" required readOnly={pending} />
        {error && <p className="feedback error" role="alert">{error}</p>}
        <button className="button primary" type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </section>
  )
}

export function App() {
  const session = useSession()
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  async function handleLogout() {
    setSigningOut(true)
    setLogoutError('')
    try {
      await logout()
    } catch {
      setLogoutError('Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <>
      <header className="site-header">
        <div className="shell topbar">
          <div className="brand">
            <span className="brand-icon"><GraduationCap size={24} aria-hidden="true" /></span>
            <span>Campus <strong>Connect</strong></span>
          </div>
          <div className="account">
            <span className="session-label" data-state={session.status} role="status">{sessionLabels[session.status]}</span>
            {session.status === 'signed-in' && (
              <button type="button" className="button quiet" onClick={handleLogout} disabled={signingOut}>
                <LogOut size={18} aria-hidden="true" /> {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="shell studio">
        <header className="studio-heading">
          {isEmulator && <span className="environment">Local auth emulator</span>}
          <h1>Campus Media Studio</h1>
          <p>Upload an image and add a caption to share with your campus community.</p>
          {session.status === 'signed-in' && <p className="identity">Signed in as {session.user.email || 'Campus member'}</p>}
        </header>
        {logoutError && <p className="feedback error" role="alert">{logoutError}</p>}
        {session.status === 'unavailable' && <p className="panel feedback error" role="alert">Firebase configuration unavailable.</p>}
        {session.status === 'loading' && <p className="panel feedback" role="status">Checking your Firebase session…</p>}
        {session.status === 'signed-out' && <Login />}
        {session.status === 'signed-in' && <MediaComposer key={session.user.uid} user={session.user} />}
      </main>
    </>
  )
}
