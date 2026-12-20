import Pusher from 'pusher-js'
import { apiBase, pusherConfig, pusherConfigured, realtimeMode } from './feedConfig'
import { postDeltaSchema } from './postSchema'
import type { PostDelta } from './postTypes'

export function subscribeToPosts(onDelta: (delta: PostDelta) => void, onReady: () => void): () => void {
  let active = true
  function deliver(payload: unknown, expectedType?: PostDelta['type']) {
    if (!active) return
    const result = postDeltaSchema.safeParse(payload)
    if (result.success && (!expectedType || result.data.type === expectedType)) onDelta(result.data)
  }

  if (realtimeMode === 'pusher') {
    if (!pusherConfigured) {
      onReady()
      return () => {}
    }
    const { key, cluster, channel: name, upsertEvent, deleteEvent } = pusherConfig
    const pusher = new Pusher(key, { cluster, forceTLS: true })
    const channel = pusher.subscribe(name)
    channel.bind('pusher:subscription_succeeded', onReady)
    channel.bind(upsertEvent, (payload: unknown) => deliver(payload, 'post.upserted'))
    channel.bind(deleteEvent, (payload: unknown) => deliver(payload, 'post.deleted'))
    return () => {
      active = false
      channel.unbind_all()
      pusher.unsubscribe(name)
      pusher.disconnect()
    }
  }

  const source = new EventSource(`${apiBase}/events`)
  source.onopen = onReady
  source.onmessage = (event: MessageEvent<string>) => {
    let payload: unknown
    try {
      payload = JSON.parse(event.data)
    } catch {
      return
    }
    deliver(payload)
  }
  return () => {
    active = false
    source.onopen = null
    source.onmessage = null
    source.close()
  }
}
