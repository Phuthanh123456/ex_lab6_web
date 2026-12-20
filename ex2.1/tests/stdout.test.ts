import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { expect, it } from 'vitest'
import { createFixture } from './fixture.js'

it('writes only valid JSON-RPC frames to stdout and logs startup on stderr', async () => {
  const files = await createFixture()
  const child = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts', 'stdio'], {
    env: { ...process.env, MCP_WORKSPACE_ROOT: files.root, MCP_DEBUG: '1' },
    stdio: 'pipe',
  })
  const done = once(child, 'close')
  const output = createInterface({ input: child.stdout })
  const lines = output[Symbol.asyncIterator]()
  let diagnostic = ''
  child.stderr.setEncoding('utf8').on('data', (chunk: string) => { diagnostic += chunk })
  const send = (frame: object) => { child.stdin.write(JSON.stringify(frame) + '\n') }
  const deadline = setTimeout(() => child.kill(), 12_000)
  try {
    send({ jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'wire-test', version: '1' } } })
    expect(JSON.parse((await lines.next()).value ?? '')).toMatchObject({
      jsonrpc: '2.0', id: 1, result: { protocolVersion: '2025-11-25' },
    })
    send({ jsonrpc: '2.0', method: 'notifications/initialized' })
    send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })
    expect(JSON.parse((await lines.next()).value ?? '')).toMatchObject({
      jsonrpc: '2.0', id: 2, result: { tools: expect.arrayContaining([expect.objectContaining({ name: 'list_workspace' })]) },
    })
    child.stdin.end()
    expect((await done)[0]).toBe(0)
    expect((await lines.next()).done).toBe(true)
    expect(diagnostic).toContain('Workspace MCP stdio started.')
  } finally {
    clearTimeout(deadline)
    output.close()
    if (child.exitCode === null && child.signalCode === null) child.kill()
    await done
    await files.close()
  }
}, 15_000)
