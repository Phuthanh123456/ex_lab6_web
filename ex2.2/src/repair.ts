import { randomUUID } from 'node:crypto'
import { lstat, open, realpath, rename, unlink } from 'node:fs/promises'
import { dirname, extname, join, relative, sep } from 'node:path'
import { createTwoFilesPatch } from 'diff'
import { z } from 'zod/v4'

export const pathInput = z.strictObject({ path: z.string().min(1).max(250) })
export const patchInput = pathInput.extend({
  before: z.string().min(1).max(8000), after: z.string().max(8000),
})
export const idInput = z.strictObject({ id: z.uuid() })
const maxBytes = 64 * 1024
const blocked = /credential|secret|private|service[-_]?account|node_modules/i
const exposed = /-----BEGIN [A-Z ]*PRIVATE KEY-----|["'](?:private_key|client_secret|access_token|api_key)["']\s*:\s*["']/i
const controls = /[^\P{Cc}\t\r\n]/u

export class RepairError extends Error {}

function checkText(source: string) {
  if (controls.test(source) || exposed.test(source)) throw new RepairError('Sensitive or binary content denied.')
  if (Buffer.byteLength(source) > maxBytes) throw new RepairError('Source exceeds 64 KiB.')
}

export async function createRepair(rootPath: string) {
  const root = await realpath(rootPath)
  const rootIdentity = await lstat(root, { bigint: true })
  if (!rootIdentity.isDirectory()) throw new RepairError('Expected a workspace directory.')
  const proposals = new Map<string, {
    path: string; original: string; updated: string; diff: string
    state: 'pending' | 'approved' | 'rejected' | 'applying' | 'applied' | 'failed'
  }>()

  async function locate(path: string) {
    pathInput.parse({ path })
    const parts = path.split(/[\\/]/)
    if (parts.some((part) => !/^[a-z0-9_][a-z0-9_.-]*$/i.test(part) || part.endsWith('.')
      || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part) || blocked.test(part))
      || !['.html', '.css', '.js', '.jsx', '.ts', '.tsx'].includes(extname(path).toLowerCase())) {
      throw new RepairError('Workspace path denied.')
    }
    const currentRoot = await lstat(root, { bigint: true })
    if (!currentRoot.isDirectory() || currentRoot.ino !== rootIdentity.ino || currentRoot.dev !== rootIdentity.dev) {
      throw new RepairError('Workspace root changed.')
    }
    let target = root
    for (const part of parts) {
      target = join(target, part)
      if ((await lstat(target)).isSymbolicLink()) throw new RepairError('Workspace link denied.')
    }
    const canonical = await realpath(target)
    if (relative(root, canonical) !== parts.join(sep)) throw new RepairError('Workspace alias denied.')
    return canonical
  }

  async function inspect(path: string) {
    const target = await locate(path)
    const expected = await lstat(target, { bigint: true })
    if (!expected.isFile() || expected.nlink !== 1n || expected.size > BigInt(maxBytes)) {
      throw new RepairError('Expected a regular source file up to 64 KiB.')
    }
    const handle = await open(target, 'r')
    try {
      const actual = await handle.stat({ bigint: true })
      if (actual.ino !== expected.ino || actual.dev !== expected.dev || await locate(path) !== target) {
        throw new RepairError('Source changed while opening.')
      }
      const bytes = Buffer.alloc(maxBytes + 1)
      let length = 0
      while (length < bytes.length) {
        const chunk = await handle.read(bytes, length, bytes.length - length, length)
        if (!chunk.bytesRead) break
        length += chunk.bytesRead
      }
      if (length > maxBytes) throw new RepairError('Source exceeds 64 KiB.')
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length))
      checkText(text)
      return { target, text, mode: Number(actual.mode & 0o777n) }
    } finally {
      await handle.close()
    }
  }

  async function propose(input: z.infer<typeof patchInput>) {
    const { path, before, after } = patchInput.parse(input)
    if (proposals.size >= 20) throw new RepairError('Proposal limit reached.')
    const { text } = await inspect(path)
    const start = text.indexOf(before)
    if (before === after || start < 0 || start !== text.lastIndexOf(before)) {
      throw new RepairError('Patch context must match exactly once and change the file.')
    }
    const updated = text.slice(0, start) + after + text.slice(start + before.length)
    checkText(updated)
    const diff = createTwoFilesPatch(path, path, text, updated, 'before', 'proposed')
    if (Buffer.byteLength(diff) > 24 * 1024) throw new RepairError('Proposal diff exceeds 24 KiB.')
    const id = randomUUID()
    proposals.set(id, { path, original: text, updated, diff, state: 'pending' })
    return { id, path, diff }
  }

  function review(id: string) {
    const item = proposals.get(id)
    if (!item) throw new RepairError('Unknown proposal.')
    return { id, path: item.path, diff: item.diff, state: item.state }
  }

  function decide(id: string, answer: string) {
    const item = proposals.get(id)
    if (!item || item.state !== 'pending') throw new RepairError('Proposal is unavailable for approval.')
    item.state = answer === `approve ${id}` ? 'approved' : 'rejected'
    return review(id)
  }

  async function apply(id: string) {
    const item = proposals.get(id)
    if (!item || item.state !== 'approved') throw new RepairError('Explicit developer approval is required.')
    item.state = 'applying'
    let temporary: string | undefined
    try {
      const file = await inspect(item.path)
      if (file.text !== item.original) throw new RepairError('Approved patch is stale.')
      const candidate = join(dirname(file.target), `.qa-${randomUUID()}.tmp`)
      const handle = await open(candidate, 'wx', file.mode)
      temporary = candidate
      try { await handle.writeFile(item.updated) } finally { await handle.close() }
      const current = await inspect(item.path)
      if (current.target !== file.target || current.text !== item.original) throw new RepairError('Approved patch is stale.')
      await rename(temporary, current.target)
      temporary = undefined
      item.state = 'applied'
      return { id, state: item.state }
    } catch (error) {
      item.state = 'failed'
      throw error
    } finally {
      if (temporary) await unlink(temporary).catch(() => undefined)
    }
  }

  async function verify(id: string) {
    const item = proposals.get(id)
    if (!item || item.state !== 'applied') throw new RepairError('Proposal has not been applied.')
    return { id, matchesApprovedText: (await inspect(item.path)).text === item.updated }
  }

  return { inspect, propose, review, decide, apply, verify }
}

export type Repair = Awaited<ReturnType<typeof createRepair>>
