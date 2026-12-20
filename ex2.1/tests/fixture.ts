import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'

export async function createFixture() {
  const parent = resolve(tmpdir())
  const base = await mkdtemp(join(parent, 'mcp-workspace-fixture-'))
  const root = join(base, 'allowed')
  const outside = join(base, 'outside')
  await Promise.all([
    mkdir(join(root, 'src'), { recursive: true }),
    mkdir(outside),
    mkdir(join(root, '.git'), { recursive: true }),
  ])
  await Promise.all([
    writeFile(join(root, 'src', 'Campus.tsx'), [
      "import { StrictMode } from 'react'",
      "throw new Error('This fixture is for static inspection only.')",
      'export function Campus() { return <StrictMode><main>Campus</main></StrictMode> }',
    ].join('\n')),
    writeFile(join(root, '.env'), 'FIXTURE_VALUE=not-a-real-secret'),
    writeFile(join(root, '.git', 'config'), '[core]'),
    writeFile(join(root, 'credentials.json'), '{}'),
    writeFile(join(root, 'neutral.txt'), '{"private_key":"synthetic-fixture"}'),
    writeFile(join(root, 'src', 'over-limit.ts'), Buffer.alloc(64 * 1024 + 1, 65)),
    writeFile(join(root, 'src', 'binary.ts'), Buffer.from([255, 254, 0, 1])),
    writeFile(join(root, 'src', 'poster.png'), 'Not a source extension'),
    writeFile(join(outside, 'neighbour.ts'), 'export const externalFixture = true'),
  ])

  return {
    root,
    outside,
    async close() {
      if (dirname(base) !== parent || !basename(base).startsWith('mcp-workspace-fixture-')) {
        throw new Error('Unexpected workspace fixture cleanup path.')
      }
      await rm(base, { recursive: true, force: true })
    },
  }
}
