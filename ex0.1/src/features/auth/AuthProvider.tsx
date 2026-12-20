import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { firebaseAuth } from '../../lib/firebase'
import { AuthContext } from './AuthContext'
import * as authService from './authService'
import type { AuthState, LoginCredentials, RegistrationPayload } from './authTypes'

function requireAuth() {
  if (firebaseAuth.status !== 'ready') throw new Error(firebaseAuth.message)
  return firebaseAuth.auth
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthState['session']>(
    firebaseAuth.status === 'ready' ? { status: 'loading' } : firebaseAuth,
  )

  useEffect(() => {
    if (firebaseAuth.status !== 'ready') return
    return authService.observeAuth(firebaseAuth.auth, (user) => {
      setSession(user ? { status: 'authenticated', user } : { status: 'unauthenticated' })
    })
  }, [])

  async function register(input: RegistrationPayload) {
    const { user, notice } = await authService.register(requireAuth(), input)
    setSession((current) => current.status === 'authenticated' && current.user.uid === user.uid
      ? { status: 'authenticated', user }
      : current)
    return notice
  }

  return (
    <AuthContext.Provider value={{
      session,
      login: (input: LoginCredentials) => authService.login(requireAuth(), input),
      register,
      logout: () => authService.logout(requireAuth()),
    }}>
      {children}
    </AuthContext.Provider>
  )
}
