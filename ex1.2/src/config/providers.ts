import { S3Client } from '@aws-sdk/client-s3'
import { applicationDefault, deleteApp, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import type { Settings } from './settings.js'

export function connectFirebase(options: Settings['auth']) {
  if (options.emulatorHost !== (process.env.FIREBASE_AUTH_EMULATOR_HOST || undefined)) {
    throw new Error('Firebase Auth Emulator host does not match the process configuration.')
  }
  const app = initializeApp(options.mode === 'live'
    ? { projectId: options.projectId, credential: applicationDefault() }
    : { projectId: options.projectId })
  const auth = getAuth(app)
  return { verify: (token: string) => auth.verifyIdToken(token), close: () => deleteApp(app) }
}

export function connectStorage({ region, endpoint, forcePathStyle, credentials }: Settings['storage']) {
  return new S3Client({ region, endpoint, forcePathStyle, credentials, requestChecksumCalculation: 'WHEN_REQUIRED' })
}
