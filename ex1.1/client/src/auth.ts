import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { auth } from './firebase'

type Session =
  | { status: 'loading' | 'unavailable' | 'signed-out' }
  | { status: 'signed-in'; user: User }

export function useSession() {
  const [session, setSession] = useState<Session>({ status: auth ? 'loading' : 'unavailable' })
  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (user) => {
      setSession(user ? { status: 'signed-in', user } : { status: 'signed-out' })
    })
  }, [])
  return session
}

export async function login(email: string, password: string) {
  if (!auth) throw new Error('Firebase configuration unavailable.')
  await signInWithEmailAndPassword(auth, email.trim(), password)
}

export async function logout() {
  if (!auth) return
  await signOut(auth)
}
