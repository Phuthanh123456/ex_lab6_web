const env = import.meta.env

export const apiBase = (env.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '')
export const realtimeMode = env.VITE_REALTIME_MODE === 'pusher' ? 'pusher' : 'local'

export const pusherConfig = {
  key: env.VITE_PUSHER_KEY?.trim() ?? '',
  cluster: env.VITE_PUSHER_CLUSTER?.trim() ?? '',
  channel: env.VITE_PUSHER_CHANNEL?.trim() || 'campus-feed',
  upsertEvent: env.VITE_PUSHER_UPSERT_EVENT?.trim() || 'post-upserted',
  deleteEvent: env.VITE_PUSHER_DELETE_EVENT?.trim() || 'post-deleted',
}

export const pusherConfigured = [pusherConfig.key, pusherConfig.cluster]
  .every((value) => value && !value.startsWith('your_'))

export function postMediaUrl(url: string): string {
  return /^https?:\/\//i.test(apiBase) ? new URL(url, apiBase).href : url
}
