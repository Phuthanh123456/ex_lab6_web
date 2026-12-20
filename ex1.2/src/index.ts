import { readSettings } from './config/settings.js'
import { launch } from './runtime.js'

try {
  const settings = readSettings()
  const runtime = await launch(settings)
  const address = runtime.server.address()
  const port = typeof address === 'object' && address ? address.port : settings.port
  console.info(`Secure Media API listening on ${settings.host}:${port}.`)
  let shutdownStarted = false
  const shutdown = async () => {
    if (shutdownStarted) return
    shutdownStarted = true
    try {
      await runtime.close()
    } catch {
      console.error('Secure Media API could not shut down cleanly.')
      process.exitCode = 1
    }
  }
  process.once('SIGINT', () => { void shutdown() })
  process.once('SIGTERM', () => { void shutdown() })
} catch (error) {
  const message = error instanceof Error && error.message.startsWith('Invalid configuration for ')
    ? error.message : 'Secure Media API could not start. Check local service configuration.'
  console.error(message)
  process.exitCode = 1
}
