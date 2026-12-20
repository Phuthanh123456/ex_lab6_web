import { postSchema, postsSchema } from './postSchema'
import type { NewPost } from './postTypes'
import { apiBase } from './feedConfig'

async function readResponse(response: Response): Promise<unknown> {
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    const message = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message
      : 'The demo server could not complete the request.'
    throw new Error(message)
  }
  return response.json()
}

export async function getPosts(signal: AbortSignal) {
  const response = await fetch(`${apiBase}/posts`, { signal })
  const payload = postsSchema.safeParse(await readResponse(response))
  if (!payload.success) throw new Error('The feed returned invalid post data.')
  return payload.data
}

export async function createPost({ caption, attachment }: NewPost, signal: AbortSignal) {
  const body = new FormData()
  body.append('caption', caption)
  if (attachment) body.append('attachment', attachment)

  const response = await fetch(`${apiBase}/posts`, { method: 'POST', body, signal })
  const payload = postSchema.safeParse(await readResponse(response))
  if (!payload.success) throw new Error('The server returned an invalid post.')
  return payload.data
}
