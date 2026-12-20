import { describe, expect, it } from 'vitest'
import { attachmentSchema, captionSchema, MAX_IMAGE_BYTES, postDeltaSchema, postsSchema } from './postSchema'
import { demoPosts } from '../../../server/demoPosts'

describe('post contracts', () => {
  it('accepts demo posts and rejects duplicate IDs or invalid timestamps', () => {
    const [post] = demoPosts
    expect(postsSchema.safeParse(demoPosts).success).toBe(true)
    expect(postsSchema.safeParse([post, post]).success).toBe(false)
    expect(postsSchema.safeParse([{ ...post, createdAt: 'yesterday' }]).success).toBe(false)
  })

  it('validates realtime deltas without a realtime connection', () => {
    expect(postDeltaSchema.safeParse({ type: 'post.upserted', post: demoPosts[0] }).success).toBe(true)
    expect(postDeltaSchema.safeParse({ type: 'post.deleted', _id: 'demo-post' }).success).toBe(true)
    expect(postDeltaSchema.safeParse({ type: 'post.deleted', _id: '' }).success).toBe(false)
    expect(postDeltaSchema.safeParse({ type: 'post.upserted', post: {} }).success).toBe(false)
  })

  it('trims captions and rejects empty or oversized captions', () => {
    expect(captionSchema.parse('  Study group  ')).toBe('Study group')
    expect(captionSchema.safeParse('   ').success).toBe(false)
    expect(captionSchema.safeParse('a'.repeat(501)).success).toBe(false)
  })

  it('checks attachment type, size and empty files', () => {
    expect(attachmentSchema.safeParse({ type: 'image/png', size: MAX_IMAGE_BYTES }).success).toBe(true)
    expect(attachmentSchema.safeParse({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 }).success).toBe(false)
    expect(attachmentSchema.safeParse({ type: 'image/png', size: 0 }).success).toBe(false)
    expect(attachmentSchema.safeParse({ type: 'text/plain', size: 100 }).success).toBe(false)
  })
})
