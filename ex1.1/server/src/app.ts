import express from 'express'
import type { ErrorRequestHandler } from 'express'
import type { VerifyIdToken } from './middleware/verifyFirebaseToken.js'
import { createUploadsRouter } from './routes/uploads.js'
import { createPostsRouter } from './routes/posts.js'
import { PublicationError } from './services/publishPost.js'
import type { createPublishPost } from './services/publishPost.js'
import type { createPresignUpload } from './services/presignUpload.js'

export function createApp(dependencies: {
  verifyIdToken: VerifyIdToken
  presignUpload: ReturnType<typeof createPresignUpload>
  publishPost: ReturnType<typeof createPublishPost>
}) {
  const app = express()
  app.disable('x-powered-by')
  app.get('/api/health', (_request, response) => { response.json({ status: 'ok' }) })
  app.use('/api/uploads', createUploadsRouter(dependencies.verifyIdToken, dependencies.presignUpload))
  app.use('/api/posts', createPostsRouter(dependencies.verifyIdToken, dependencies.publishPost))
  app.use((_request, response) => { response.status(404).json({ message: 'Route not found.' }) })

  const reportError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
    if (response.headersSent) {
      next(error)
      return
    }
    if (error instanceof PublicationError) {
      response.status(error.status).json({ message: error.message })
      return
    }
    if (error && typeof error === 'object' && 'type' in error) {
      if (error.type === 'entity.parse.failed') {
        response.status(400).json({ message: 'Invalid JSON body.' })
        return
      }
      if (error.type === 'entity.too.large') {
        response.status(413).json({ message: 'JSON body is too large.' })
        return
      }
    }
    // Errors from signing or persistence can contain provider credentials or URLs.
    console.error('Campus Media API request failed.')
    response.status(500).json({ message: 'Could not complete the request.' })
  }
  app.use(reportError)
  return app
}
