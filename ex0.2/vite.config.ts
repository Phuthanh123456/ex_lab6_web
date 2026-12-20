import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { createDemoApi } from './server/demoApi.ts'
import { createPostEvents } from './server/postEvents.ts'

function demoApi(env: Record<string, string>): Plugin {
  function createApi() {
    return createDemoApi(createPostEvents(env))
  }
  return {
    name: 'campus-local-demo',
    configureServer(server) {
      server.middlewares.use('/api', createApi())
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api', createApi())
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), demoApi(loadEnv(mode, process.cwd(), ['VITE_', 'PUSHER_']))],
  test: { include: ['src/**/*.test.ts', 'src/**/*.test.tsx'] },
}))
