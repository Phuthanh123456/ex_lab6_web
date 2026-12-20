export interface User {
  uid: string
  email: string | null
  displayName: string | null
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegistrationPayload extends LoginCredentials {
  displayName: string
  passwordConfirmation: string
}

export interface AuthState {
  session:
    | { status: 'loading' | 'unauthenticated' }
    | { status: 'authenticated'; user: User }
    | { status: 'configuration-unavailable' | 'error'; message: string }
}
