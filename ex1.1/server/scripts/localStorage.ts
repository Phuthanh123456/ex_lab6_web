import type { ServerConfig } from '../src/config/env.js'

export function assertLocalStorage(config: ServerConfig) {
  if (!config.S3_ENDPOINT || !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(config.S3_ENDPOINT).hostname)
      || !config.S3_ACCESS_KEY_ID || !config.S3_SECRET_ACCESS_KEY) {
    throw new Error('Local storage commands require a loopback S3 endpoint and explicit local credentials.')
  }
}
