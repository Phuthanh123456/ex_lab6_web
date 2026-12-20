import { once } from 'node:events'
import { deleteApp } from 'firebase-admin/app'
import { createConnection } from 'mongoose'
import { createApp } from './app.js'
import { createFirebase } from './config/firebase.js'
import { createStorageClient } from './config/storage.js'
import type { ServerConfig } from './config/env.js'
import { createUploadGrantModel } from './models/uploadGrant.js'
import { createPostModel } from './models/post.js'
import { createPresignUpload } from './services/presignUpload.js'
import { createPublishPost } from './services/publishPost.js'
import { presignInput } from './services/uploadPolicy.js'

export async function startServer(config: ServerConfig) {
  const storage = createStorageClient(config)
  const database = createConnection(config.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  let firebase: ReturnType<typeof createFirebase> | undefined
  async function closeDependencies() {
    storage.destroy()
    await Promise.all([
      database.close(),
      firebase ? deleteApp(firebase.firebaseApp) : undefined,
    ])
  }

  try {
    await database.asPromise()
    firebase = createFirebase(config)
    const uploadGrants = createUploadGrantModel(database)
    const posts = createPostModel(database)
    await Promise.all([uploadGrants.init(), posts.init()])
    const app = createApp({
      verifyIdToken: firebase.verifyIdToken,
      presignUpload: createPresignUpload({
        client: storage,
        bucket: config.S3_BUCKET,
        ttlSeconds: config.S3_PRESIGN_TTL_SECONDS,
        saveGrant: async (grant) => (await uploadGrants.create(grant))._id.toHexString(),
      }),
      publishPost: createPublishPost({
        client: storage,
        bucket: config.S3_BUCKET,
        findGrant: async (uploadId) => {
          const grant = await uploadGrants.findById(uploadId).lean()
          if (!grant) return null
          return { ...presignInput.parse(grant), ownerUid: grant.ownerUid,
            objectKey: grant.objectKey, expiresAt: grant.expiresAt }
        },
        isPublished: async (uploadId) => Boolean(await posts.exists({ uploadId })),
        savePost: async (input) => {
          const post = await posts.create(input)
          return { id: post._id.toHexString(), createdAt: post.createdAt }
        },
      }),
    })
    const server = app.listen(config.PORT, config.API_HOST)
    await once(server, 'listening')
    return {
      server,
      async close() {
        try {
          await new Promise<void>((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve())
          })
        } finally {
          await closeDependencies()
        }
      },
    }
  } catch (error) {
    await closeDependencies()
    throw error
  }
}
