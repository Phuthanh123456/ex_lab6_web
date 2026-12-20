import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  webServer: {
    command: 'npm run dev -w client -- --port 4312 --strictPort',
    url: 'http://127.0.0.1:4312',
    env: {
      VITE_FIREBASE_AUTH_MODE: 'emulator',
      VITE_API_BASE_URL: '/api',
      MEDIA_API_PROXY_TARGET: 'http://127.0.0.1:4315',
    },
  },
  use: { baseURL: 'http://127.0.0.1:4312', viewport: { width: 1440, height: 960 }, browserName: 'chromium' },
})
