import { expect, it, vi } from 'vitest'
import { demoPosts } from '../../../server/demoPosts'
import { subscribeToPosts } from './postRealtime'

const sdk = vi.hoisted(() => ({
  construct: vi.fn(),
  bind: vi.fn<(name: string, callback: (payload?: unknown) => void) => void>(),
  unbindAll: vi.fn(),
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
  disconnect: vi.fn(),
}))

vi.mock('./feedConfig', () => ({
  apiBase: '/api',
  realtimeMode: 'pusher',
  pusherConfigured: true,
  pusherConfig: {
    key: 'mock-public-key', cluster: 'ap1', channel: 'campus-feed',
    upsertEvent: 'post-upserted', deleteEvent: 'post-deleted',
  },
}))

vi.mock('pusher-js', () => ({
  default: class {
    constructor(key: string, options: unknown) { sdk.construct(key, options) }
    subscribe(name: string) {
      sdk.subscribe(name)
      return { bind: sdk.bind, unbind_all: sdk.unbindAll }
    }
    unsubscribe = sdk.unsubscribe
    disconnect = sdk.disconnect
  },
}))

it('validates Pusher events and unbinds, unsubscribes and disconnects its owned client', () => {
  const handlers = new Map<string, (payload?: unknown) => void>()
  sdk.bind.mockImplementation((name, callback) => { handlers.set(name, callback) })
  const onDelta = vi.fn()
  const onReady = vi.fn()
  const dispose = subscribeToPosts(onDelta, onReady)
  expect(sdk.construct).toHaveBeenCalledWith('mock-public-key', { cluster: 'ap1', forceTLS: true })
  expect(sdk.subscribe).toHaveBeenCalledWith('campus-feed')
  handlers.get('pusher:subscription_succeeded')?.()
  expect(onReady).toHaveBeenCalledOnce()
  const valid = { type: 'post.upserted', post: demoPosts[0] }
  handlers.get('post-upserted')?.({ type: 'post.upserted', post: {} })
  handlers.get('post-deleted')?.(valid)
  handlers.get('post-upserted')?.(valid)
  expect(onDelta.mock.calls).toEqual([[valid]])
  dispose()
  expect(sdk.unbindAll).toHaveBeenCalledOnce()
  expect(sdk.unsubscribe).toHaveBeenCalledWith('campus-feed')
  expect(sdk.disconnect).toHaveBeenCalledOnce()
  expect(sdk.unbindAll.mock.invocationCallOrder[0]).toBeLessThan(sdk.unsubscribe.mock.invocationCallOrder[0])
  expect(sdk.unsubscribe.mock.invocationCallOrder[0]).toBeLessThan(sdk.disconnect.mock.invocationCallOrder[0])
  handlers.get('post-upserted')?.(valid)
  expect(onDelta).toHaveBeenCalledOnce()
})
