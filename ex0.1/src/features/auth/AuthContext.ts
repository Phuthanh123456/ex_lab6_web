import { createContext } from 'react'
import type { AuthState, LoginCredentials, RegistrationPayload } from './authTypes'

interface AuthContextValue extends AuthState {
  login: (input: LoginCredentials) => Promise<void>
  register: (input: RegistrationPayload) => Promise<string | null>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
