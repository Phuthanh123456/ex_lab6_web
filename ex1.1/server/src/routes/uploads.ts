import express, { Router } from 'express'
import type { RequestHandler } from 'express'
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js'
import type { AuthLocals, VerifyIdToken } from '../middleware/verifyFirebaseToken.js'
import type { createPresignUpload } from '../services/presignUpload.js'
import { presignInput } from '../services/uploadPolicy.js'

export function createUploadsRouter(
  verify: VerifyIdToken,
  presign: ReturnType<typeof createPresignUpload>,
) {
  const router = Router()
  const requestPresign: RequestHandler<Record<string, never>, unknown, unknown, unknown, AuthLocals> =
    async (request, response) => {
      const { success, data, error } = presignInput.safeParse(request.body)
      if (!success) {
        response.status(400).json({ message: 'Invalid upload metadata.', fields: error.flatten().fieldErrors })
        return
      }
      const result = await presign(response.locals.authUid, data)
      response.set('Cache-Control', 'no-store').status(201).json(result)
    }

  router.post('/presign', verifyFirebaseToken(verify), express.json({ limit: '8kb' }), requestPresign)
  return router
}
