import { Schema } from 'mongoose'
import type { Connection } from 'mongoose'

const schema = new Schema({
  authorUid: { type: String, required: true, immutable: true },
  uploadId: { type: Schema.Types.ObjectId, required: true, immutable: true, unique: true },
  mediaKey: { type: String, required: true, immutable: true, unique: true },
  caption: { type: String, trim: true, maxlength: 500, default: '' },
}, { timestamps: true, strict: 'throw' })

schema.index({ authorUid: 1, createdAt: -1 })

export function createPostModel(connection: Connection) {
  return connection.model('Post', schema)
}
