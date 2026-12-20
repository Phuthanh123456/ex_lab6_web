import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import type { Auth } from 'firebase/auth'

type FirebaseAuthConfig =
  | { status: 'ready'; auth: Auth }
  | { status: 'configuration-unavailable' | 'error'; message: string }

function configureAuth(): FirebaseAuthConfig {
  const env = import.meta.env
  const useEmulator = env.DEV && env.VITE_FIREBASE_AUTH_EMULATOR === 'true'
  const config = {
    apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
    projectId: env.VITE_FIREBASE_PROJECT_ID?.trim(),
    appId: env.VITE_FIREBASE_APP_ID?.trim(),
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || undefined,
  }
  const required = [config.apiKey, config.authDomain, config.projectId, config.appId]

  if (!useEmulator && required.some((value) => !value || value.startsWith('your_'))) {
    return {
      status: 'configuration-unavailable',
      message: 'Firebase configuration unavailable. Set the web configuration or enable the local emulator.',
    }
  }

  try {
    const app = initializeApp(useEmulator
      ? { projectId: 'demo-campus-identity', apiKey: 'local-demo-key' }
      : config)
    const auth = getAuth(app)
    if (useEmulator) connectAuthEmulator(auth, 'http://127.0.0.1:9099')
    return { status: 'ready', auth }
  } catch {
    return { status: 'error', message: 'Firebase Authentication could not start.' }
  }
}

export const firebaseAuth = configureAuth()
