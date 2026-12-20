import { serveStdio } from '@modelcontextprotocol/server/stdio'
import type { Workspace } from '../security/workspace.js'
import { createWorkspaceServer } from '../server/workspaceServer.js'

export function startStdio(workspace: Workspace) {
  return serveStdio(() => createWorkspaceServer(workspace), {
    onerror: () => console.error('MCP stdio transport reported an error.'),
  })
}
