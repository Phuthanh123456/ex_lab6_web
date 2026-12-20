import { randomUUID } from 'node:crypto'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import type { S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { uploadExtensions } from './uploadPolicy.js'
import type { PresignInput } from './uploadPolicy.js'

export interface UploadGrantData extends PresignInput {
  ownerUid: string
  objectKey: string
  expiresAt: Date
}

export interface PresignResult {
  uploadId: string
  uploadUrl: string
  expiresAt: string
  headers: { 'Content-Type': PresignInput['mimeType']; 'If-None-Match': '*' }
}

export function createPresignUpload(options: {
  client: S3Client
  bucket: string
  ttlSeconds: number
  saveGrant: (grant: UploadGrantData) => Promise<string>
}) {
  const { client, bucket, ttlSeconds, saveGrant } = options
  return async (ownerUid: string, input: PresignInput): Promise<PresignResult> => {
    const objectKey = `uploads/${randomUUID()}.${uploadExtensions[input.mimeType]}`
    const signingDate = new Date(Math.floor(Date.now() / 1000) * 1000)
    const expiresAt = new Date(signingDate.getTime() + ttlSeconds * 1000)
    const headers = { 'Content-Type': input.mimeType, 'If-None-Match': '*' } as const
    const uploadUrl = await getSignedUrl(client, new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ContentType: headers['Content-Type'],
      ContentLength: input.size,
      IfNoneMatch: headers['If-None-Match'],
    }), {
      signingDate,
      expiresIn: ttlSeconds,
      signableHeaders: new Set(['content-type', 'content-length', 'if-none-match']),
    })
    const uploadId = await saveGrant({ ownerUid, objectKey, expiresAt, ...input })
    return { uploadId, uploadUrl, expiresAt: expiresAt.toISOString(), headers }
  }
}
