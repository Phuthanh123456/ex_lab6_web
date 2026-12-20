import { Schema } from 'mongoose'
import type { Connection } from 'mongoose'

function isMediaUrl(value: string): boolean {
  if (!URL.canParse(value)) return false
  const url = new URL(value)
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  return !url.username && !url.password && (url.protocol === 'https:' || (loopback && url.protocol === 'http:'))
}

const postSchema = new Schema({
  authorUid: { type: String, required: true, trim: true, maxlength: 128 },
  mediaUrl: { type: String, required: true, trim: true, maxlength: 2048, validate: isMediaUrl },
  caption: { type: String, trim: true, maxlength: 500, default: '' },
}, { strict: 'throw', timestamps: true })

postSchema.index({ authorUid: 1, createdAt: -1 }, { name: 'posts_by_author_recent' })

export function postModel(connection: Connection) {
  return connection.model('Post', postSchema)
}
