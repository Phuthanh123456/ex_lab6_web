interface ViteTypeOptions {
  strictImportMetaEnv: unknown
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_REALTIME_MODE?: string
  readonly VITE_PUSHER_KEY?: string
  readonly VITE_PUSHER_CLUSTER?: string
  readonly VITE_PUSHER_CHANNEL?: string
  readonly VITE_PUSHER_UPSERT_EVENT?: string
  readonly VITE_PUSHER_DELETE_EVENT?: string
}
