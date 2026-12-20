import { constants } from 'node:fs'
import type { BigIntStats } from 'node:fs'
import { lstat, open, opendir, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { WorkspaceError } from './errors.js'
import { allowedName, allowedTextExtension, workspaceSegments } from './pathPolicy.js'

export const maxFileBytes = 64 * 1024
const maxDirectoryScan = 2048
// eslint-disable-next-line no-control-regex -- Allow text whitespace while rejecting binary control bytes.
const invalidText = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u
const decoder = new TextDecoder('utf-8', { fatal: true })
const credentialMarker = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----|["'](?:private_key|client_secret|access_token|aws_secret_access_key)["']\s*:\s*["'][^"'\s]+/i

function sameFile(left: BigIntStats, right: BigIntStats): boolean {
  return left.ino === right.ino && left.dev === right.dev
}

function assertInside(root: string, candidate: string) {
  const childPath = relative(root, candidate)
  if (childPath === '..' || childPath.startsWith(`..${sep}`) || isAbsolute(childPath)) {
    throw new WorkspaceError('PATH_DENIED', 'The workspace path is outside the configured root.')
  }
  if (childPath) workspaceSegments(childPath, false)
}

function assertReadable(stat: BigIntStats) {
  if (!stat.isFile()) throw new WorkspaceError('NOT_A_FILE', 'The path must identify a normal file.')
  if (stat.nlink !== 1n) throw new WorkspaceError('PATH_DENIED', 'Files with additional hard links are blocked.')
  if (stat.size > BigInt(maxFileBytes)) {
    throw new WorkspaceError('FILE_TOO_LARGE', 'The source file exceeds the 64 KiB limit.')
  }
}

export async function createWorkspace(rootArgument: string) {
  const root = await realpath(rootArgument)
  const rootStat = await lstat(root, { bigint: true })
  if (!rootStat.isDirectory()) throw new WorkspaceError('NOT_A_DIRECTORY', 'The configured root must be a directory.')

  async function resolveChecked(segments: string[]) {
    const currentRoot = await lstat(root, { bigint: true })
    if (!currentRoot.isDirectory() || !sameFile(rootStat, currentRoot)) {
      throw new WorkspaceError('WORKSPACE_UNAVAILABLE', 'The configured workspace root changed.')
    }
    let path = root
    let stat = currentRoot
    for (const part of segments) {
      path = join(path, part)
      stat = await lstat(path, { bigint: true })
      if (stat.isSymbolicLink()) {
        throw new WorkspaceError('PATH_DENIED', 'Symbolic links and junctions are blocked.')
      }
    }
    const canonical = await realpath(path)
    assertInside(root, canonical)
    const resolvedStat = await lstat(canonical, { bigint: true })
    if (resolvedStat.isSymbolicLink() || !sameFile(stat, resolvedStat)) {
      throw new WorkspaceError('PATH_DENIED', 'The workspace entry changed while resolving its path.')
    }
    return { path: canonical, stat: resolvedStat }
  }

  async function list(input: string, limit: number) {
    const segments = workspaceSegments(input, true)
    const entry = await resolveChecked(segments)
    if (!entry.stat.isDirectory()) throw new WorkspaceError('NOT_A_DIRECTORY', 'The path must identify a directory.')
    const directory = await opendir(entry.path)
    const entries: Array<{ name: string; kind: 'file' | 'directory' }> = []
    let scanned = 0
    let truncated = false
    for await (const item of directory) {
      if (++scanned > maxDirectoryScan) {
        truncated = true
        break
      }
      if (item.isSymbolicLink() || !allowedName(item.name)) continue
      if (item.isDirectory()) entries.push({ name: item.name, kind: 'directory' })
      else if (item.isFile() && allowedTextExtension(item.name)) entries.push({ name: item.name, kind: 'file' })
      if (entries.length > limit) {
        truncated = true
        break
      }
    }
    const checked = await resolveChecked(segments)
    if (!sameFile(entry.stat, checked.stat)) {
      throw new WorkspaceError('PATH_DENIED', 'The directory changed during listing.')
    }
    entries.sort((first, second) => first.name.localeCompare(second.name, 'en'))
    return { path: segments.join('/') || '.', entries: entries.slice(0, limit), truncated }
  }

  async function read(input: string) {
    const segments = workspaceSegments(input, false)
    const file = await resolveChecked(segments)
    if (!allowedTextExtension(file.path)) {
      throw new WorkspaceError('UNSUPPORTED_FILE', 'This file type is outside the source text allowlist.')
    }
    assertReadable(file.stat)
    const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0)
    const handle = await open(file.path, flags)
    try {
      const opened = await handle.stat({ bigint: true })
      const checked = await resolveChecked(segments)
      assertReadable(opened)
      if (!sameFile(opened, file.stat) || !sameFile(opened, checked.stat)) {
        throw new WorkspaceError('PATH_DENIED', 'The file changed before it could be read.')
      }

      const bytes = Buffer.alloc(maxFileBytes + 1)
      let offset = 0
      while (offset < bytes.length) {
        const { bytesRead } = await handle.read(bytes, offset, bytes.length - offset, offset)
        if (bytesRead === 0) break
        offset += bytesRead
      }
      if (offset > maxFileBytes) throw new WorkspaceError('FILE_TOO_LARGE', 'The source file exceeds the 64 KiB limit.')
      const finalPath = await resolveChecked(segments)
      if (!sameFile(opened, finalPath.stat)) throw new WorkspaceError('PATH_DENIED', 'The file changed during reading.')

      let text: string
      try {
        text = decoder.decode(bytes.subarray(0, offset))
      } catch {
        throw new WorkspaceError('UNSUPPORTED_FILE', 'The file is not valid UTF-8 text.')
      }
      if (invalidText.test(text)) throw new WorkspaceError('UNSUPPORTED_FILE', 'The file contains binary control bytes.')
      if (credentialMarker.test(text)) throw new WorkspaceError('SENSITIVE_CONTENT', 'The file contains a recognized credential marker.')
      return { path: segments.join('/'), bytes: offset, text }
    } finally {
      await handle.close()
    }
  }

  return { list, read }
}

export type Workspace = Awaited<ReturnType<typeof createWorkspace>>
