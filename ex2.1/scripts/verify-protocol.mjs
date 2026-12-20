import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath, URL } from 'node:url'
import { execPath } from 'node:process'
import { log } from 'node:console'
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { createWorkspace } from '../dist/security/workspace.js'
import { startHttp } from '../dist/transports/http.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const revision = '2026-07-28'

async function verify(transport) {
  const client = new Client({ name: 'workspace-protocol-verification', version: '1.0.0' }, {
    versionNegotiation: { mode: { pin: revision } },
  })
  let transportErrors = 0
  client.onerror = () => { transportErrors++ }
  try {
    await client.connect(transport)
    const { tools } = await client.listTools()
    assert.equal(tools.length, 3)
    assert.ok(tools.every((tool) => tool.inputSchema.type === 'object' && tool.outputSchema?.type === 'object'))
    const valid = await client.callTool({ name: 'read_workspace_file', arguments: { path: 'src/index.ts' } })
    assert.equal(valid.structuredContent?.path, 'src/index.ts')
    const denied = await client.callTool({ name: 'read_workspace_file', arguments: { path: '.env' } })
    assert.equal(denied.isError, true)
    assert.equal(denied.structuredContent?.error?.code, 'PATH_DENIED')
    const invalid = await client.callTool({ name: 'read_workspace_file', arguments: { path: 42 } })
    assert.equal(invalid.isError, true)
    assert.equal((await client.listTools()).tools.length, 3)
    assert.equal(transportErrors, 0)
    return { tools: tools.map(({ name }) => name), validRead: valid.structuredContent.bytes,
      denied: 'PATH_DENIED', invalidInputRejected: true, transportErrors }
  } finally {
    await client.close()
  }
}

const stdio = await verify(new StdioClientTransport({
  command: execPath,
  args: [fileURLToPath(new URL('../dist/index.js', import.meta.url)), 'stdio'],
  env: { MCP_WORKSPACE_ROOT: root },
  stderr: 'pipe',
}))
const http = await startHttp(await createWorkspace(root), 0)
let streamableHttp
try {
  const response = await globalThis.fetch(http.url, { method: 'POST', headers: { Origin: 'https://outside.example.test' } })
  assert.equal(response.status, 403)
  await response.body?.cancel()
  streamableHttp = await verify(new StreamableHTTPClientTransport(new URL(http.url)))
} finally {
  await http.close()
}
await assert.rejects(() => globalThis.fetch(http.url))
const evidence = { revision, stdio, streamableHttp, originRejectionStatus: 403, listenerClosed: true }
await writeFile(new URL('../docs/transport-verification.json', import.meta.url), JSON.stringify(evidence, null, 2) + '\n')
log(evidence)
