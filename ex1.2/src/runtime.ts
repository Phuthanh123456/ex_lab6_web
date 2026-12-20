import { once } from 'node:events'
import { createConnection } from 'mongoose'
import { createApp } from './app.js'
import { connectFirebase, connectStorage } from './config/providers.js'
import type { Settings } from './config/settings.js'
import { createSigner } from './media/signing.js'
import { createAvatarStorage } from './media/avatar.js'
import { postModel } from './models/post.js'

export async function launch(settings: Settings) {
  const storage = connectStorage(settings.storage)
  const database = createConnection(settings.mongoUri, { serverSelectionTimeoutMS: 5000 })
  let firebase: ReturnType<typeof connectFirebase> | undefined

  async function disposeProviders() {
    storage.destroy()
    await Promise.all([database.close(), firebase?.close()])
  }

  try {
    await database.asPromise()
    const posts = postModel(database)
    await posts.init()
    firebase = connectFirebase(settings.auth)
    const { bucket, ttlSeconds } = settings.storage
    const app = createApp({
      verify: firebase.verify,
      sign: createSigner(storage, bucket, ttlSeconds),
      storeAvatar: createAvatarStorage(storage, bucket),
    })
    const server = app.listen(settings.port, settings.host)
    await once(server, 'listening')
    return {
      server,
      posts,
      async close() {
        try {
          await new Promise<void>((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve())
          })
        } finally {
          await disposeProviders()
        }
      },
    }
  } catch (error) {
    await disposeProviders()
    throw error
  }
}
