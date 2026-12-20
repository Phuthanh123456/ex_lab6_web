import { Schema } from 'mongoose'
import type { Connection } from 'mongoose'
import { maxUploadBytes, supportedMimeTypes } from '../services/uploadPolicy.js'

const schema = new Schema({
  ownerUid: { type: String, required: true, immutable: true, index: true },
  objectKey: { type: String, required: true, immutable: true, unique: true },
  mimeType: { type: String, required: true, immutable: true, enum: supportedMimeTypes },
  size: { type: Number, required: true, immutable: true, min: 1, max: maxUploadBytes, validate: Number.isInteger },
  expiresAt: { type: Date, required: true, immutable: true },
}, { timestamps: true, strict: 'throw' })

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export function createUploadGrantModel(connection: Connection) {
  return connection.model('UploadGrant', schema)
}
