import { applicationDefault, initializeApp } from 'firebase-admin/app'
import type { App, AppOptions } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import type { ServerConfig } from './env.js'

export function createFirebase(project: Pick<ServerConfig,
  'FIREBASE_PROJECT_ID' | 'FIREBASE_AUTH_MODE' | 'FIREBASE_AUTH_EMULATOR_HOST'>) {
  // The Admin SDK reads this setting directly from the process environment.
  if ((process.env.FIREBASE_AUTH_EMULATOR_HOST || undefined) !== project.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('Firebase emulator configuration does not match the process environment.')
  }
  const options: AppOptions = { projectId: project.FIREBASE_PROJECT_ID }
  if (project.FIREBASE_AUTH_MODE === 'live') options.credential = applicationDefault()
  const firebaseApp = initializeApp(options)
  return { firebaseApp, verifyIdToken: createIdTokenVerifier(firebaseApp) }
}

function createIdTokenVerifier(app: App) {
  const auth = getAuth(app)
  return (token: string) => auth.verifyIdToken(token)
}
