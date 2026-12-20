import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword,
  signOut, updateProfile,
} from 'firebase/auth'
import type { Auth, User as FirebaseUser } from 'firebase/auth'
import { loginSchema, registrationSchema } from './authSchemas'
import type { User } from './authTypes'

function toUser({ uid, email, displayName }: FirebaseUser): User {
  return { uid, email, displayName }
}

export function observeAuth(auth: Auth, onChange: (user: User | null) => void) {
  return onAuthStateChanged(auth, (user) => onChange(user ? toUser(user) : null))
}

export async function login(auth: Auth, input: unknown): Promise<void> {
  const { email, password } = loginSchema.parse(input)
  await signInWithEmailAndPassword(auth, email, password)
}

export async function register(auth: Auth, input: unknown) {
  const { email, password, displayName } = registrationSchema.parse(input)
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  try {
    await updateProfile(user, { displayName })
    return { user: toUser(user), notice: null }
  } catch {
    return { user: toUser(user), notice: 'Account created. The display name could not be saved.' }
  }
}

export async function logout(auth: Auth): Promise<void> {
  await signOut(auth)
}

export function authErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof FirebaseError)) return fallback
  switch (error.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect.'
    case 'auth/network-request-failed':
      return 'Could not reach Firebase. Check the connection and try again.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again later.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Choose a password that meets the Firebase project policy.'
    default:
      return fallback
  }
}
