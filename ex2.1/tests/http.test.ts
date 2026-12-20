import { Client } from '@modelcontextprotocol/client'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { expect, it } from 'vitest'
import { createWorkspace } from '../src/security/workspace.js'
import { startHttp } from '../src/transports/http.js'
import { parseOrigins } from '../src/transports/httpPolicy.js'
import { readOutput, toolErrorOutput } from '../src/tools/schemas.js'
import { createFixture } from './fixture.js'

it('rejects wildcard, opaque and non-canonical origin configuration', () => {
  for (const invalid of ['*', 'null', 'http://localhost:9000/path', 'https://*.example.test']) {
    expect(() => parseOrigins(invalid)).toThrow()
  }
  expect(parseOrigins('http://localhost:9000,https://example.test')).toEqual([
    'http://localhost:9000', 'https://example.test',
  ])
})

it('uses real Streamable HTTP, enforces exact origins and closes the listener', async () => {
  const files = await createFixture()
  const trusted = 'http://127.0.0.1:9876'
  const http = await startHttp(await createWorkspace(files.root), 0, trusted)
  const client = new Client({ name: 'workspace-http-test', version: '1.0.0' }, {
    versionNegotiation: { mode: { pin: '2026-07-28' } },
  })
  try {
    const url = new URL(http.url)
    expect(url.hostname).toBe('127.0.0.1')
    for (const origin of ['https://outside.example.test', 'null', 'http://127.0.0.1:9877', '']) {
      const denied = await fetch(url, { method: 'POST', headers: { Origin: origin } })
      expect(denied.status).toBe(403)
      await denied.body?.cancel()
    }
    await client.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers: { Origin: trusted } } }))
    const { tools } = await client.listTools()
    expect(tools).toHaveLength(3)
    expect(tools.every((tool) => tool.outputSchema?.type === 'object')).toBe(true)
    const source = await client.callTool({ name: 'read_workspace_file', arguments: { path: 'src/Campus.tsx' } })
    expect(readOutput.parse(source.structuredContent).text).toContain('function Campus')
    const missing = await client.callTool({ name: 'read_workspace_file', arguments: { path: 'src/missing.ts' } })
    expect(missing.isError).toBe(true)
    expect(toolErrorOutput.parse(missing.structuredContent).error.code).toBe('NOT_FOUND')
    expect(JSON.stringify(missing)).not.toContain(files.root)
  } finally {
    await client.close()
    await http.close()
    await files.close()
  }
  await expect(fetch(http.url)).rejects.toThrow()
})
