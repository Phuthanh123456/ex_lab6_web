import { GetObjectCommand, HeadObjectCommand, S3ServiceException } from '@aws-sdk/client-s3'
import type { S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { z } from 'zod'
import type { UploadGrantData } from './presignUpload.js'

export const publicationInput = z.strictObject({
  uploadId: z.string().regex(/^[a-f0-9]{24}$/i),
  caption: z.string().trim().max(500),
})

export class PublicationError extends Error {
  constructor(readonly status: 403 | 404 | 409 | 410 | 422 | 502, message: string) {
    super(message)
  }
}

interface StoredPostInput {
  uploadId: string
  authorUid: string
  mediaKey: string
  caption: string
}

export interface PublishedPost {
  id: string
  caption: string
  createdAt: string
  mediaUrl: string
}

export function createPublishPost(dependencies: {
  client: S3Client
  bucket: string
  findGrant: (uploadId: string) => Promise<UploadGrantData | null>
  isPublished: (uploadId: string) => Promise<boolean>
  savePost: (post: StoredPostInput) => Promise<{ id: string; createdAt: Date }>
}) {
  const { client, bucket, findGrant, isPublished, savePost } = dependencies
  return async (uid: string, { uploadId, caption }: z.infer<typeof publicationInput>): Promise<PublishedPost> => {
    const grant = await findGrant(uploadId)
    if (!grant) throw new PublicationError(404, 'Upload grant not found or already expired.')
    if (grant.ownerUid !== uid) throw new PublicationError(403, 'This upload belongs to another account.')
    const assertValidTime = () => {
      if (grant.expiresAt.getTime() <= Date.now()) throw new PublicationError(410, 'The upload grant has expired.')
    }
    assertValidTime()
    if (await isPublished(uploadId)) throw new PublicationError(409, 'This upload has already been published.')

    const object = { Bucket: bucket, Key: grant.objectKey }
    const details = await client.send(new HeadObjectCommand(object)).catch((error: unknown) => {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) {
        throw new PublicationError(422, 'The uploaded file is missing from storage.')
      }
      throw new PublicationError(502, 'Could not verify the uploaded file. Try again.')
    })
    if (details.ContentType !== grant.mimeType || details.ContentLength !== grant.size) {
      throw new PublicationError(422, 'The stored file does not match the upload grant.')
    }

    const mediaUrl = await getSignedUrl(client, new GetObjectCommand(object), { expiresIn: 300 })
    assertValidTime()
    try {
      const post = await savePost({ uploadId, authorUid: uid, mediaKey: grant.objectKey, caption })
      return { id: post.id, createdAt: post.createdAt.toISOString(), caption, mediaUrl }
    } catch (error) {
      // The unique uploadId index arbitrates concurrent completions.
      if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
        throw new PublicationError(409, 'This upload has already been published.')
      }
      throw error
    }
  }
}
