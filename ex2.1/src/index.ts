import { createWorkspace } from './security/workspace.js'
import { startStdio } from './transports/stdio.js'

const root = process.env.MCP_WORKSPACE_ROOT
if (!root) {
  console.error('Set MCP_WORKSPACE_ROOT to the directory the server may read.')
  process.exitCode = 1
} else {
  try {
    startStdio(await createWorkspace(root))
  } catch {
    console.error('Could not start the MCP server. Check the configured workspace directory.')
    process.exitCode = 1
  }
}
