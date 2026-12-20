import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4326'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL, browserName: 'chromium', headless: true },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4326 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
})
