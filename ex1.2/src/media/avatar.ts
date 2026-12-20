import { PutObjectCommand } from '@aws-sdk/client-s3'
import type { S3Client } from '@aws-sdk/client-s3'
import type { RequestHandler } from 'express'
import multer, { MulterError } from 'multer'
import sharp from 'sharp'
import { HttpError } from '../middleware/errorHandler.js'
import type { MediaHandler } from '../middleware/auth.js'
import { imageKey, isImageType, maxImageBytes } from './images.js'
import type { ImageType } from './images.js'

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const formats = { 'image/png': 'png', 'image/jpeg': 'jpeg', 'image/webp': 'webp' } as const

function detectImageType(bytes: Buffer): ImageType | undefined {
  if (bytes.subarray(0, 8).equals(pngSignature)) return 'image/png'
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg'
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
}

const parseMultipart = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxImageBytes, files: 1, fields: 0, parts: 2 },
  fileFilter(_request, file, next) {
    if (!isImageType(file.mimetype)) {
      next(new HttpError(415, 'INVALID_MIME', 'Avatar MIME must be image/jpeg, image/png or image/webp.'))
      return
    }
    next(null, true)
  },
}).single('avatar')

export const parseAvatar: RequestHandler = (request, response, next) => {
  if (!request.is('multipart/form-data')) {
    throw new HttpError(400, 'MALFORMED_MULTIPART', 'Send a multipart form with one avatar file.')
  }
  parseMultipart(request, response, (error: unknown) => {
    if (!error || error instanceof MulterError || error instanceof HttpError) {
      next(error)
      return
    }
    next(new HttpError(400, 'MALFORMED_MULTIPART', 'The multipart form could not be parsed.'))
  })
}

export type StoreAvatar = (uid: string, image: { contentType: ImageType; bytes: Buffer }) => Promise<string>

export function avatarController(store: StoreAvatar): MediaHandler {
  return async (request, response) => {
    const file = request.file
    if (!file) throw new HttpError(400, 'MISSING_FILE', 'The avatar file field is required.')
    if (file.buffer.length > maxImageBytes) throw new HttpError(413, 'FILE_TOO_LARGE', 'The avatar exceeds 5 MiB.')
    const contentType = detectImageType(file.buffer)
    if (!contentType || contentType !== file.mimetype) {
      throw new HttpError(415, 'INVALID_MAGIC_BYTES', 'The file signature does not match the declared avatar MIME.')
    }

    const image = sharp(file.buffer, { failOn: 'warning', limitInputPixels: 16_777_216 })
    let bytes: Buffer
    try {
      bytes = await image.autoOrient().toFormat(formats[contentType]).toBuffer()
    } catch {
      throw new HttpError(422, 'INVALID_IMAGE', 'The avatar could not be decoded as a complete image within the size limits.')
    } finally {
      image.destroy()
    }
    if (bytes.length > maxImageBytes) {
      throw new HttpError(413, 'FILE_TOO_LARGE', 'The normalized avatar exceeds 5 MiB.')
    }
    const objectKey = await store(response.locals.uid, { bytes, contentType }).catch(() => {
      throw new HttpError(502, 'STORAGE_FAILURE', 'Avatar storage could not complete the upload.')
    })
    response.status(201).json({ objectKey, contentType, size: bytes.length })
  }
}

export function createAvatarStorage(client: S3Client, bucket: string): StoreAvatar {
  return async (uid, { bytes, contentType }) => {
    const objectKey = imageKey('avatars', uid, contentType)
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: bytes,
      ContentLength: bytes.length,
      ContentType: contentType,
    }))
    return objectKey
  }
}
