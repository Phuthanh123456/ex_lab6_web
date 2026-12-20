import { PutObjectCommand } from '@aws-sdk/client-s3'
import type { S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { z } from 'zod'
import { imageKey, imageTypes, maxImageBytes } from './images.js'

export const uploadMetadata = z.strictObject({
  contentType: z.enum(imageTypes),
  size: z.number().int().min(1).max(maxImageBytes),
})

export type UploadMetadata = z.infer<typeof uploadMetadata>
export type SignUpload = (uid: string, metadata: UploadMetadata) => Promise<{
  uploadUrl: string
  objectKey: string
  expiresIn: number
  headers: { 'Content-Type': UploadMetadata['contentType'] }
}>

export function createSigner(storage: S3Client, bucket: string, expiresIn: number): SignUpload {
  if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > 300) {
    throw new Error('Presign lifetime must be between 1 and 300 seconds.')
  }
  return async (uid, { contentType, size }) => {
    const objectKey = imageKey('posts', uid, contentType)
    const uploadUrl = await getSignedUrl(storage, new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ContentType: contentType,
      ContentLength: size,
    }), { expiresIn, signableHeaders: new Set(['content-type', 'content-length']) })
    return { uploadUrl, objectKey, expiresIn, headers: { 'Content-Type': contentType } }
  }
}
