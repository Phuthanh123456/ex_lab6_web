import { z } from 'zod'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const imageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const
export const imageTypeSchema = z.enum(imageTypes)
export const captionSchema = z.string().trim().min(1, 'Write a caption before posting.')
  .max(500, 'Use at most 500 characters.')

const requiredText = z.string().trim().min(1)
const mediaUrl = z.union([z.httpUrl(), z.string().regex(/^\/(?!\/)[a-z0-9/_\-.]+$/i)])

export const postSchema = z.object({
  _id: requiredText,
  author: z.object({ name: requiredText.max(80) }),
  caption: captionSchema,
  media: z.object({ url: mediaUrl, alt: requiredText.max(180) }).optional(),
  createdAt: z.iso.datetime(),
})

export const postsSchema = z.array(postSchema).refine(
  (posts) => new Set(posts.map((post) => post._id)).size === posts.length,
  'Posts must have unique IDs.',
)

export const postDeltaSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('post.upserted'), post: postSchema }),
  z.object({ type: z.literal('post.deleted'), _id: requiredText }),
])

export const attachmentSchema = z.object({
  type: imageTypeSchema,
  size: z.number().int().positive().max(MAX_IMAGE_BYTES),
})
