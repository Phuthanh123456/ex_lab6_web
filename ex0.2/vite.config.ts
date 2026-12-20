import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { createDemoApi } from './server/demoApi.ts'

const demoApi: Plugin = {
  name: 'campus-local-demo',
  configureServer(server) {
    server.middlewares.use('/api', createDemoApi())
  },
  configurePreviewServer(server) {
    server.middlewares.use('/api', createDemoApi())
  },
}

export default defineConfig({
  plugins: [react(), demoApi],
  test: { include: ['src/**/*.test.ts'] },
})
