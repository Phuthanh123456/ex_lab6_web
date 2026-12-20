import { randomUUID } from 'node:crypto'
import express from 'express'
import type { ErrorRequestHandler } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { attachmentSchema, captionSchema, MAX_IMAGE_BYTES, postsSchema } from '../src/features/feed/postSchema.ts'
import type { Post } from '../src/features/feed/postTypes'
import { demoPosts } from './demoPosts.ts'
import type { PostEvents } from './postEvents.ts'

const maxNewPosts = 20
const multipart = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fields: 1, fileSize: MAX_IMAGE_BYTES + 1, fieldSize: 4096 },
}).single('attachment')
const captionBody = z.strictObject({ caption: captionSchema })

function validImage(file: Express.Multer.File): boolean {
  if (!attachmentSchema.safeParse({ type: file.mimetype, size: file.size }).success) return false
  const { buffer, mimetype } = file
  switch (mimetype) {
    case 'image/png':
      return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    case 'image/jpeg':
      return buffer.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
    case 'image/webp':
      return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
    default:
      return false
  }
}

export function createDemoApi(events: PostEvents) {
  const app = express()
  const initialPosts = postsSchema.parse(demoPosts)
  const published: Post[] = []
  const attachments = new Map<string, Express.Multer.File>()
  app.disable('x-powered-by')
  app.use((_request, response, next) => {
    response.set('X-Content-Type-Options', 'nosniff')
    response.set('Cache-Control', 'no-store')
    next()
  })

  app.get('/posts', (_request, response) => {
    response.json([...published, ...initialPosts])
  })
  app.get('/events', events.connectLocal)

  app.post('/posts', (request, response, next) => {
    if (!request.is('multipart/form-data')) {
      response.status(415).json({ message: 'Send the post as multipart form data.' })
      return
    }
    next()
  }, multipart, (request, response) => {
    const input = captionBody.safeParse(request.body)
    if (!input.success) {
      response.status(400).json({ message: 'Provide a caption between 1 and 500 characters.' })
      return
    }
    const attachment = request.file
    if (attachment && !validImage(attachment)) {
      response.status(400).json({ message: 'Choose a valid JPEG, PNG or WebP image up to 5 MiB.' })
      return
    }

    if (published.length >= maxNewPosts) {
      response.status(409).json({ message: 'The local demo has reached its post limit. Restart it to clear new posts.' })
      return
    }
    const _id = randomUUID()
    const post: Post = {
      _id,
      author: { name: 'Demo Student' },
      caption: input.data.caption,
      createdAt: new Date().toISOString(),
      media: attachment ? { url: `/api/media/${_id}`, alt: 'Image shared by Demo Student' } : undefined,
    }
    if (attachment) attachments.set(_id, attachment)
    published.unshift(post)
    void events.publish({ type: 'post.upserted', post }).catch(() => {
      console.warn('Could not broadcast a post delta. The post is available in the next snapshot.')
    })
    response.status(201).json(post)
  })

  app.get('/media/:id', (request, response) => {
    const file = attachments.get(request.params.id)
    if (!file) {
      response.status(404).end()
      return
    }
    response.type(file.mimetype).send(file.buffer)
  })

  const handleUploadError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
    if (response.headersSent) {
      next(error)
      return
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      response.status(413).json({ message: 'The attachment exceeds 5 MiB.' })
      return
    }
    response.status(400).json({ message: 'Could not read the multipart post. Check the caption and attachment.' })
  }
  app.use(handleUploadError)
  return app
}
