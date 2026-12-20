import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4182'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  webServer: {
    command: 'npm run dev -- --port 4182 --strictPort',
    url: baseURL,
    env: { VITE_REALTIME_MODE: 'local', VITE_API_BASE_URL: '/api' },
  },
  use: { baseURL, browserName: 'chromium', viewport: { width: 1440, height: 960 } },
})
