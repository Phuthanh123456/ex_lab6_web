import { once } from 'node:events'
import { createServer } from 'node:http'
import type { ServerResponse } from 'node:http'
import { hostHeaderValidation, toNodeHandler } from '@modelcontextprotocol/node'
import { createMcpHandler } from '@modelcontextprotocol/server'
import type { Workspace } from '../security/workspace.js'
import { createWorkspaceServer } from '../server/workspaceServer.js'
import { parseOrigins } from './httpPolicy.js'

const host = '127.0.0.1'
const maxRequestBodySize = 64 * 1024

function reject(response: ServerResponse, status: number, message: string) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message } }))
}

export async function startHttp(workspace: Workspace, port: number, originConfig?: string) {
  const origins = new Set(parseOrigins(originConfig))
  const validateHost = hostHeaderValidation([host, 'localhost'])
  const handler = createMcpHandler(() => createWorkspaceServer(workspace), { maxRequestBodySize })
  const nodeHandler = toNodeHandler(handler, { maxRequestBodySize })
  const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, (request, response) => {
    if (!validateHost(request, response)) return
    const origin = request.headersDistinct.origin
    if (origin && (origin.length !== 1 || !origins.has(origin[0]))) {
      reject(response, 403, 'Origin is not allowed.')
      return
    }
    if (request.url !== '/mcp') {
      reject(response, 404, 'Endpoint not found.')
      return
    }
    void nodeHandler(request, response).catch(() => {
      console.error('MCP HTTP request failed.')
      if (response.headersSent) response.destroy()
      else reject(response, 500, 'MCP HTTP request failed.')
    })
  })
  try {
    server.listen(port, host)
    await once(server, 'listening')
  } catch (error) {
    await handler.close()
    throw error
  }
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Unexpected HTTP listener address.')
  origins.add(`http://${host}:${address.port}`)
  origins.add(`http://localhost:${address.port}`)
  let shutdown: Promise<void> | undefined
  return {
    url: `http://${host}:${address.port}/mcp`,
    close() {
      shutdown ??= Promise.all([
        handler.close(),
        new Promise<void>((resolve, rejectClose) => {
          server.close((error) => error ? rejectClose(error) : resolve())
        }),
      ]).then(() => undefined)
      return shutdown
    },
  }
}
