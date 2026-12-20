import { link, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createWorkspace, maxFileBytes } from '../src/security/workspace.js'
import { createFixture } from './fixture.js'

let files: Awaited<ReturnType<typeof createFixture>>
let workspace: Awaited<ReturnType<typeof createWorkspace>>

beforeEach(async () => {
  files = await createFixture()
  workspace = await createWorkspace(files.root)
})
afterEach(async () => { await files?.close() })

it('lists eligible names, enforces limits and reads UTF-8 source', async () => {
  const result = await workspace.list('.', 100)
  expect(result.entries).toEqual([
    { name: 'neutral.txt', kind: 'file' },
    { name: 'src', kind: 'directory' },
  ])
  expect(await workspace.list('.', 1)).toMatchObject({ truncated: true, entries: [expect.any(Object)] })
  const source = await workspace.read('src\\Campus.tsx')
  expect(source.path).toBe('src/Campus.tsx')
  expect(source.text).toContain('export function Campus()')
  expect(source.bytes).toBe(Buffer.byteLength(source.text))
})

it.each([
  '../outside/neighbour.ts', 'src/../../outside/neighbour.ts', '/rooted.ts', 'C:\\rooted.ts',
  'C:relative.ts', '\\server\\share\\source.ts', '.env', '.git/config', 'credentials.json',
  'src/Campus.tsx:stream', 'src/./Campus.tsx', 'src/NUL.ts', 'src/Campus.tsx.',
])('denies disallowed workspace path: %s', async (path) => {
  await expect(workspace.read(path)).rejects.toMatchObject({ code: 'PATH_DENIED' })
})

it('rejects large, binary and credential-bearing text files', async () => {
  expect(maxFileBytes).toBe(65_536)
  await expect(workspace.read('src/over-limit.ts')).rejects.toMatchObject({ code: 'FILE_TOO_LARGE' })
  await expect(workspace.read('src/binary.ts')).rejects.toMatchObject({ code: 'UNSUPPORTED_FILE' })
  await expect(workspace.read('src/poster.png')).rejects.toMatchObject({ code: 'UNSUPPORTED_FILE' })
  await expect(workspace.read('neutral.txt')).rejects.toMatchObject({ code: 'SENSITIVE_CONTENT' })
})

it('blocks a directory link or Windows junction leading outside the workspace', async () => {
  await symlink(files.outside, join(files.root, 'shortcut'), process.platform === 'win32' ? 'junction' : 'dir')
  await expect(workspace.read('shortcut/neighbour.ts')).rejects.toMatchObject({ code: 'PATH_DENIED' })
  await expect(workspace.list('shortcut', 20)).rejects.toMatchObject({ code: 'PATH_DENIED' })
  expect((await workspace.list('.', 100)).entries).not.toContainEqual({ name: 'shortcut', kind: 'directory' })
})

it('blocks a hard link to a file outside the workspace', async () => {
  await link(join(files.outside, 'neighbour.ts'), join(files.root, 'linked.ts'))
  await expect(workspace.read('linked.ts')).rejects.toMatchObject({ code: 'PATH_DENIED' })
})

it('denies a harmless-looking alias to a sensitive directory inside the root', async () => {
  const sensitive = join(files.root, '.git')
  await writeFile(join(sensitive, 'fixture.ts'), 'export const fixture = true')
  await symlink(sensitive, join(files.root, 'notes'), process.platform === 'win32' ? 'junction' : 'dir')
  await expect(workspace.read('notes/fixture.ts')).rejects.toMatchObject({ code: 'PATH_DENIED' })
  await expect(workspace.list('notes', 10)).rejects.toMatchObject({ code: 'PATH_DENIED' })
})
