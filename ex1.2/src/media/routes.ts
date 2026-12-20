import { Router, json } from 'express'
import { verifyFirebaseToken } from '../middleware/auth.js'
import type { MediaHandler, VerifyFirebaseIdToken } from '../middleware/auth.js'
import { uploadMetadata } from './signing.js'
import type { SignUpload } from './signing.js'

export function mediaRoutes(verify: VerifyFirebaseIdToken, sign: SignUpload) {
  const routes = Router()
  const requireAuth = verifyFirebaseToken(verify)
  const presign: MediaHandler = async (request, response) => {
    const metadata = uploadMetadata.parse(request.body)
    const signed = await sign(response.locals.uid, metadata)
    response.set('Cache-Control', 'no-store').status(201).json(signed)
  }
  routes.post('/presign', requireAuth, json({ limit: '4kb' }), presign)
  return routes
}
