import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'MEDIA_')
  const proxy = { '/api': { target: env.MEDIA_API_PROXY_TARGET || 'http://127.0.0.1:4311' } }
  return { plugins: [react()], server: { proxy }, preview: { proxy } }
})
