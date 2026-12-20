import express from 'express'
import type { VerifyFirebaseIdToken } from './middleware/auth.js'
import { verifyFirebaseToken } from './middleware/auth.js'
import { createErrorHandler, HttpError } from './middleware/errorHandler.js'
import { mediaRoutes } from './media/routes.js'
import type { SignUpload } from './media/signing.js'
import { avatarController, parseAvatar } from './media/avatar.js'
import type { StoreAvatar } from './media/avatar.js'

export function createApp({ verify, sign, storeAvatar, reportFailure = () => console.error('Secure Media API request failed.') }: {
  verify: VerifyFirebaseIdToken
  sign: SignUpload
  storeAvatar: StoreAvatar
  reportFailure?: () => void
}) {
  const app = express()
  app.disable('x-powered-by')
  app.get('/api/health', (_request, response) => { response.json({ status: 'ok' }) })
  app.use('/api/uploads', mediaRoutes(verify, sign))
  app.post('/api/avatar', verifyFirebaseToken(verify), parseAvatar, avatarController(storeAvatar))
  app.use(() => { throw new HttpError(404, 'NOT_FOUND', 'The route was not found.') })
  app.use(createErrorHandler(reportFailure))
  return app
}
