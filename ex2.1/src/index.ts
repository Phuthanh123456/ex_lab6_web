import { createWorkspace } from './security/workspace.js'
import { startStdio } from './transports/stdio.js'
import { startHttp } from './transports/http.js'

const root = process.env.MCP_WORKSPACE_ROOT
if (!root) {
  console.error('Set MCP_WORKSPACE_ROOT to the directory the server may read.')
  process.exitCode = 1
} else {
  try {
    const workspace = await createWorkspace(root)
    const args = process.argv.slice(2)
    if (args.length === 0 || (args.length === 1 && args[0] === 'stdio')) {
      startStdio(workspace)
      if (process.env.MCP_DEBUG === '1') console.error('Workspace MCP stdio started.')
    } else if (args.length === 1 && args[0] === 'http') {
      const configuredPort = process.env.MCP_HTTP_PORT ?? '4331'
      const port = Number(configuredPort)
      if (!/^\d+$/.test(configuredPort) || port > 65535) throw new Error('Invalid HTTP port.')
      const http = await startHttp(workspace, port, process.env.MCP_HTTP_ALLOWED_ORIGINS)
      console.error(`Workspace MCP HTTP listening at ${http.url}`)
      const close = () => { void http.close().catch(() => { process.exitCode = 1 }) }
      process.once('SIGINT', close)
      process.once('SIGTERM', close)
    } else {
      throw new Error('Unknown transport.')
    }
  } catch {
    console.error('Could not start the MCP server. Check workspace and transport settings.')
    process.exitCode = 1
  }
}
