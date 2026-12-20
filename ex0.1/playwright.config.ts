import { defineConfig } from '@playwright/test'

const emulator = Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST)
const port = emulator ? 4174 : 4173
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests',
  outputDir: emulator ? 'test-results/emulator' : 'test-results/smoke',
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    env: {
      VITE_FIREBASE_API_KEY: '',
      VITE_FIREBASE_AUTH_DOMAIN: '',
      VITE_FIREBASE_PROJECT_ID: '',
      VITE_FIREBASE_APP_ID: '',
      VITE_FIREBASE_AUTH_EMULATOR: String(emulator),
    },
  },
  use: { baseURL, browserName: 'chromium' },
  projects: [
    { name: 'smoke', testMatch: 'mount.spec.ts' },
    { name: 'emulator', testMatch: 'auth.spec.ts' },
  ],
})
