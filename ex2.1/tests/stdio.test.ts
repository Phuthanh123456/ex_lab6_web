import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { inspectOutput, listOutput, readOutput, toolErrorOutput } from '../src/tools/schemas.js'
import { createFixture } from './fixture.js'

const client = new Client({ name: 'workspace-test-client', version: '1.0.0' }, {
  versionNegotiation: { mode: { pin: '2026-07-28' } },
})
let files: Awaited<ReturnType<typeof createFixture>>

beforeAll(async () => {
  files = await createFixture()
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: ['--import', 'tsx', 'src/index.ts'],
    env: { MCP_WORKSPACE_ROOT: files.root },
    stderr: 'pipe',
  }))
})
afterAll(async () => {
  try {
    await client.close()
  } finally {
    await files?.close()
  }
})

it('discovers all tools with declared schemas and returns validated structured output', async () => {
  const { tools } = await client.listTools()
  expect(tools.map(({ name }) => name).sort()).toEqual(['inspect_component', 'list_workspace', 'read_workspace_file'])
  for (const tool of tools) {
    expect(tool.inputSchema.type).toBe('object')
    expect(tool.outputSchema?.type).toBe('object')
    expect(tool.annotations?.readOnlyHint).toBe(true)
  }

  const listing = await client.callTool({ name: 'list_workspace', arguments: { path: '.', limit: 10 } })
  expect(listing.isError).not.toBe(true)
  expect(listOutput.parse(listing.structuredContent).entries).toContainEqual({ name: 'src', kind: 'directory' })
  const source = await client.callTool({ name: 'read_workspace_file', arguments: { path: 'src/Campus.tsx' } })
  expect(readOutput.parse(source.structuredContent).text).toContain('function Campus()')
  const component = await client.callTool({ name: 'inspect_component', arguments: { path: 'src/Campus.tsx' } })
  expect(inspectOutput.parse(component.structuredContent)).toEqual({
    path: 'src/Campus.tsx', hasJsx: true, imports: ['react'], exports: ['Campus'],
    componentCandidates: ['Campus'], truncated: false,
  })
})

it.each([
  ['.env', 'PATH_DENIED'],
  ['../outside/neighbour.ts', 'PATH_DENIED'],
  ['src/does-not-exist.ts', 'NOT_FOUND'],
])('returns a structured tool error for %s', async (path, code) => {
  const result = await client.callTool({ name: 'read_workspace_file', arguments: { path } })
  expect(result.isError).toBe(true)
  expect(toolErrorOutput.parse(result.structuredContent).error.code).toBe(code)
  expect(JSON.stringify(result)).not.toContain(files.root)
})

it('rejects invalid input schema without closing the process', async () => {
  const invalid = await client.callTool({ name: 'read_workspace_file', arguments: { path: 17 } })
  expect(invalid.isError).toBe(true)
  expect(invalid.content).toEqual(expect.arrayContaining([expect.objectContaining({
    type: 'text',
    text: expect.stringMatching(/invalid|expected/i),
  })]))
  const valid = await client.callTool({ name: 'list_workspace', arguments: {} })
  expect(listOutput.parse(valid.structuredContent).path).toBe('.')
})

it('bounds the entire serialized tool result after JSON escaping', async () => {
  await writeFile(join(files.root, 'escaping.txt'), '\\'.repeat(64 * 1024))
  const result = await client.callTool({ name: 'read_workspace_file', arguments: { path: 'escaping.txt' } })
  expect(result.isError).toBe(true)
  expect(toolErrorOutput.parse(result.structuredContent).error.code).toBe('OUTPUT_TOO_LARGE')
  expect(Buffer.byteLength(JSON.stringify(result))).toBeLessThan(1024)
})
