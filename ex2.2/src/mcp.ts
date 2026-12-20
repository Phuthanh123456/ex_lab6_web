import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { Client as GoogleMcpClient } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { GoogleGenAI, mcpToTool } from '@google/genai'
import { z } from 'zod/v4'

const customEntry = resolve('../ex2.1/dist/index.js')
const profile = ['--headless', '--isolated']
const chrome = process.env.CHROME_PATH || (existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '')

async function connect(name: string, args: string[], env?: Record<string, string>) {
  const client = new Client({ name, version: '0.1.0' })
  const transport = new StdioClientTransport({ command: process.execPath, args, env, stderr: 'inherit' })
  try {
    await client.connect(transport, { timeout: 20_000 })
    return client
  } catch (error) {
    await transport.close()
    throw error
  }
}

export async function openMcp(root: string) {
  const clients: Client[] = []
  try {
    const web = await connect('qa-playwright', [
      resolve('node_modules/@playwright/mcp/cli.js'), ...profile,
      ...(chrome ? ['--executable-path', chrome] : []),
    ])
    clients.push(web)
    const devtools = await connect('qa-devtools', [
      resolve('node_modules/chrome-devtools-mcp/out/Default/gen/src/bin/chrome-devtools-mcp.js'), ...profile,
      '--no-usage-statistics', '--no-performance-crux', ...(chrome ? ['--executablePath', chrome] : []),
    ])
    clients.push(devtools)
    const workspace = await connect('qa-workspace', [customEntry], { MCP_WORKSPACE_ROOT: root })
    clients.push(workspace)
    return { web, devtools, workspace, close: () => Promise.all(clients.map((client) => client.close())) }
  } catch (error) {
    await Promise.allSettled(clients.map((client) => client.close()))
    throw error
  }
}

async function toolText(client: Client, name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args }, { timeout: 30_000 })
  const text = result.content.flatMap((item) => item.type === 'text' ? [item.text] : []).join('\n')
  if (result.isError) throw new Error(`${name}: ${text.slice(0, 500)}`)
  return text
}

export async function inspectMcpSource(client: Client, path: string) {
  const result = await client.callTool({ name: 'read_workspace_file', arguments: { path } })
  if (result.isError) throw new Error('Custom workspace MCP denied the source.')
  return z.object({ path: z.literal(path), text: z.string() }).parse(result.structuredContent).text
}

export async function snapshot(web: Client, url: string) {
  await toolText(web, 'browser_navigate', { url })
  return toolText(web, 'browser_snapshot')
}

export async function collectBrowser(web: Client, devtools: Client, url: string) {
  const accessibility = await snapshot(web, url)
  await toolText(web, 'browser_press_key', { key: 'Tab' })
  const focused = await toolText(web, 'browser_snapshot')
  await toolText(web, 'browser_press_key', { key: 'Tab' })
  await toolText(web, 'browser_press_key', { key: 'Enter' })
  const submitted = await toolText(web, 'browser_snapshot')
  const pages = await toolText(devtools, 'list_pages')
  const id = /(?:^|\n)\s*(\d+):\s+about:blank\b/.exec(pages)?.[1]
  if (!id) throw new Error('DevTools did not provide the isolated blank page.')
  const pageId = Number(id)
  await toolText(devtools, 'navigate_page', { pageId, type: 'url', url })
  const consoleErrors = await toolText(devtools, 'list_console_messages', { pageId, types: ['error'] })
  const network = await toolText(devtools, 'list_network_requests', { pageId })
  const requestId = /reqid=(\d+)[^\n]*GET[^\n]*\/style\.css/i.exec(network)?.[1]
  const requestDetails = requestId ? await toolText(devtools, 'get_network_request', { pageId, reqid: Number(requestId) }) : null
  const timing = await toolText(devtools, 'evaluate_script', { pageId, function: `async () => {
    let last = null;
    if (PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')) {
      const observer = new PerformanceObserver(list => {
        last = list.getEntries().at(-1)?.startTime ?? last;
      });
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
      await new Promise(resolve => setTimeout(resolve, 250));
      observer.disconnect();
    }
    return { lcpMs: last, inpMs: null, waterfall: performance.getEntriesByType('resource').map(entry => ({
      path: new URL(entry.name).pathname, startMs: entry.startTime, durationMs: entry.duration,
      transferBytes: entry.transferSize, encodedBodyBytes: entry.encodedBodySize
    })) };
  }` })
  return { accessibility, focused, submitted, consoleErrors, network, requestDetails, timing }
}

export async function verifyNativeGeminiBridge(root: string, live = false) {
  const child = spawn(process.execPath, [customEntry, 'http'], {
    env: { ...process.env, MCP_WORKSPACE_ROOT: root, MCP_HTTP_PORT: '0', MCP_HTTP_ALLOWED_ORIGINS: '' },
    stdio: ['ignore', 'ignore', 'pipe'],
  })
  const exit = once(child, 'close')
  const lines = createInterface({ input: child.stderr })
  const client = new GoogleMcpClient({ name: 'genai-bridge-check', version: '0.1.0' })
  const timeout = setTimeout(() => child.kill(), 15_000)
  try {
    let address: string | undefined
    for await (const line of lines) {
      address = /HTTP listening at (http:\/\/127\.0\.0\.1:\d+\/mcp)/.exec(line)?.[1]
      if (address) break
    }
    if (!address) throw new Error('Local custom HTTP MCP did not start.')
    await client.connect(new StreamableHTTPClientTransport(new URL(address)), { timeout: 10_000 })
    const declaration = await mcpToTool(client).tool()
    const names = declaration.functionDeclarations?.map((entry) => entry.name) ?? []
    if (!names.includes('read_workspace_file')) throw new Error('Gemini MCP declaration discovery failed.')
    if (live) {
      const apiKey = process.env.GEMINI_API_KEY
      const model = process.env.GEMINI_MODEL
      if (!apiKey || !model) throw new Error('Missing Gemini credentials or model ID.')
      await new GoogleGenAI({ apiKey }).models.generateContent({
        model, contents: 'List the available local developer tool purposes without calling them.',
        config: { tools: [declaration], automaticFunctionCalling: { disable: true }, abortSignal: AbortSignal.timeout(30_000) },
      })
    }
    return { transport: 'loopback Streamable HTTP', declarations: names, liveModelCalled: live }
  } finally {
    clearTimeout(timeout)
    lines.close()
    await client.close().finally(() => { child.kill() })
    await exit
  }
}
