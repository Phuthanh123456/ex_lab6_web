import { readConfig } from './config/env.js'
import { startServer } from './startServer.js'

async function main() {
  const config = readConfig()
  const { server, close } = await startServer(config)
  const address = server.address()
  console.info(`Campus Media API listening on ${typeof address === 'object' && address ? address.port : config.PORT}.`)
  let closing = false
  function shutdown() {
    if (closing) return
    closing = true
    void close().catch(() => {
      console.error('Campus Media API shutdown failed.')
      process.exitCode = 1
    })
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}

main().catch((error: unknown) => {
  const message = error instanceof Error && error.message.startsWith('Invalid server configuration:')
    ? error.message
    : 'Campus Media API startup failed. Check MongoDB and Firebase configuration.'
  console.error(message)
  process.exitCode = 1
})
