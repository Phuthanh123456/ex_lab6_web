import type { RequestHandler, Response } from 'express'
import Pusher from 'pusher'
import type { PostDelta } from '../src/features/feed/postTypes'

export interface PostEvents {
  connectLocal: RequestHandler
  publish: (delta: PostDelta) => Promise<void>
}

export function createPostEvents(env: Record<string, string>): PostEvents {
  if (env.VITE_REALTIME_MODE === 'pusher') {
    const appId = env.PUSHER_APP_ID?.trim()
    const key = env.VITE_PUSHER_KEY?.trim()
    const secret = env.PUSHER_SECRET?.trim()
    const cluster = env.VITE_PUSHER_CLUSTER?.trim()
    const channel = env.VITE_PUSHER_CHANNEL?.trim() || 'campus-feed'
    const upsert = env.VITE_PUSHER_UPSERT_EVENT?.trim() || 'post-upserted'
    const remove = env.VITE_PUSHER_DELETE_EVENT?.trim() || 'post-deleted'
    const pusher = appId && key && secret && cluster
      && [appId, key, secret, cluster].every((entry) => !entry.startsWith('your_'))
      ? new Pusher({ appId, key, secret, cluster, useTLS: true, timeout: 5000 })
      : null
    if (!pusher) console.warn('Pusher publishing is unavailable. Check the server configuration.')

    return {
      connectLocal: (_request, response) => { response.sendStatus(404) },
      async publish(delta) {
        if (pusher) await pusher.trigger(channel, delta.type === 'post.upserted' ? upsert : remove, delta)
      },
    }
  }

  const clients = new Set<Response>()
  return {
    connectLocal(_request, response) {
      response.set('Content-Type', 'text/event-stream')
      response.flushHeaders()
      clients.add(response)
      const heartbeat = setInterval(() => response.write(': heartbeat\n\n'), 20_000)
      response.on('close', () => {
        clearInterval(heartbeat)
        clients.delete(response)
      })
    },
    async publish(delta) {
      const message = `data: ${JSON.stringify(delta)}\n\n`
      for (const client of clients) client.write(message)
    },
  }
}
