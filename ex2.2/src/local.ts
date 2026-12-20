import { once } from 'node:events'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { runAgent } from './agent.js'
import { collectBrowser, inspectMcpSource, openMcp, snapshot, verifyNativeGeminiBridge } from './mcp.js'
import { liveModel, qaMock } from './models.js'
import { createRepair } from './repair.js'

const routes = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
])

async function main() {
  const temp = resolve(tmpdir())
  const root = await mkdtemp(join(temp, 'campus-qa-copy-'))
  let origin = ''
  const server = createServer((req, res) => {
    const route = routes.get(req.url ?? '')
    if (req.url === '/favicon.ico') { res.writeHead(204).end(); return }
    if (!route || req.method !== 'GET') { res.writeHead(404).end(); return }
    void readFile(join(root, route[0])).then((bytes) => {
      res.writeHead(200, { 'Content-Type': route[1], 'Content-Length': bytes.byteLength,
        'Access-Control-Allow-Origin': origin, 'Cache-Control': 'no-store' }).end(bytes)
    }).catch(() => res.writeHead(500).end())
  })
  let mcp: Awaited<ReturnType<typeof openMcp>> | undefined
  try {
    await cp('fixtures', root, { recursive: true })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Fixture listener unavailable.')
    origin = `http://127.0.0.1:${address.port}`
    const url = origin + '/'
    mcp = await openMcp(root)
    const browser = await collectBrowser(mcp.web, mcp.devtools, url)
    const noName = /(?:^|\n)\s*- textbox(?:\s*\[|\s*(?:\n|$))/.test(browser.accessibility)
    if (!noName || !browser.accessibility.includes('Campus Study Desk') || !browser.accessibility.includes('Save topic')
      || !/- textbox \[(?:active|focused)\]/.test(browser.focused) || !browser.submitted.includes('Study topic saved.')) {
      throw new Error(`The expected accessibility or keyboard fixture evidence was not observed.\n${JSON.stringify({
        accessibility: browser.accessibility, focused: browser.focused, submitted: browser.submitted,
      }, null, 2)}`)
    }
    const repair = await createRepair(root)
    const live = process.argv.includes('--live')
    const bridge = await verifyNativeGeminiBridge(root, live && process.argv.includes('--native-gemini'))
    const workspace = mcp.workspace
    const agent = await runAgent(live ? liveModel(true) : qaMock(noName), repair,
      `Examine the missing accessible name in index.html. Snapshot evidence:\n${browser.accessibility}`,
      { inspect: (path) => inspectMcpSource(workspace, path) })
    const [proposal] = agent.proposals
    if (!proposal) throw new Error(`Agent produced no proposal (${agent.stopReason}).`)
    console.log(JSON.stringify({ target: proposal.path, id: proposal.id, diff: proposal.diff }, null, 2))
    let decision = 'no-approval'
    let verification: unknown = null
    if (process.argv.includes('--reject')) {
      decision = repair.decide(proposal.id, 'reject').state
    } else if (process.stdin.isTTY && !process.argv.includes('--review-only')) {
      const terminal = createInterface({ input: process.stdin, output: process.stdout })
      try {
        const response = await terminal.question(`Type approve ${proposal.id} to apply to the temporary copy, or reject: `,
          { signal: AbortSignal.timeout(120_000) }).catch(() => '')
        decision = repair.decide(proposal.id, response).state
      } finally {
        terminal.close()
      }
    }
    if (decision === 'approved') {
      await repair.apply(proposal.id)
      const after = await snapshot(mcp.web, url)
      verification = { ...(await repair.verify(proposal.id)), accessibility: after,
        accessibleNameObserved: /textbox "Study topic"/.test(after) }
      if (!/textbox "Study topic"/.test(after)) throw new Error('Patched accessible name not observed.')
    }
    await mkdir('docs', { recursive: true })
    await writeFile(`docs/qa-${decision}.json`, JSON.stringify({
      mode: live ? 'gemini' : 'mock', url, browser, agent, bridge, decision, verification,
    }, null, 2) + '\n')
    console.log(`Evidence: docs/qa-${decision}.json`)
  } finally {
    try { await mcp?.close() } finally {
      try {
        if (server.listening) await new Promise<void>((done) => server.close(() => done()))
      } finally {
        if (dirname(root) === temp && basename(root).startsWith('campus-qa-copy-')) await rm(root, { recursive: true, force: true })
      }
    }
  }
}

try { await main() } catch (error) {
  console.error(error instanceof Error ? error.message : 'Local QA run failed.')
  process.exitCode = 1
}
