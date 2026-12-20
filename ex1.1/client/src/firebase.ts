import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import type { Auth } from 'firebase/auth'

const env = import.meta.env
const emulator = env.VITE_FIREBASE_AUTH_MODE === 'emulator'
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim(),
  appId: env.VITE_FIREBASE_APP_ID?.trim(),
}

export function initializeAuth(): Auth | null {
  if (emulator) {
    const auth = getAuth(initializeApp({ apiKey: 'local-emulator-web-key', projectId: 'demo-campus-media' }))
    connectAuthEmulator(auth, 'http://127.0.0.1:9199')
    return auth
  }
  if (Object.values(config).some((value) => !value || value.startsWith('your_'))) return null
  return getAuth(initializeApp(config))
}

export const auth = initializeAuth()
export const isEmulator = emulator
