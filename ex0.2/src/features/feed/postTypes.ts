import type { z } from 'zod'
import type { postDeltaSchema, postSchema } from './postSchema'

export type Post = z.infer<typeof postSchema>
export type PostDelta = z.infer<typeof postDeltaSchema>

export interface NewPost {
  caption: string
  attachment?: File
}

export type FeedState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; posts: Post[] }
