import express, { Router } from 'express'
import type { RequestHandler } from 'express'
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js'
import type { AuthLocals, VerifyIdToken } from '../middleware/verifyFirebaseToken.js'
import { publicationInput } from '../services/publishPost.js'
import type { createPublishPost } from '../services/publishPost.js'

export function createPostsRouter(verify: VerifyIdToken, publish: ReturnType<typeof createPublishPost>) {
  const router = Router()
  const complete: RequestHandler<Record<string, never>, unknown, unknown, unknown, AuthLocals> =
    async (request, response) => {
      const input = publicationInput.safeParse(request.body)
      if (!input.success) {
        response.status(400).json({ message: 'Provide an upload ID and a caption of at most 500 characters.' })
        return
      }
      const post = await publish(response.locals.authUid, input.data)
      response.set('Cache-Control', 'no-store').status(201).json(post)
    }
  router.post('/', verifyFirebaseToken(verify), express.json({ limit: '8kb' }), complete)
  return router
}
