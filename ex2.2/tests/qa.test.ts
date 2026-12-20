import { lstat, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { runAgent } from '../src/agent.js'
import { labeled, mockModel, qaMock, unlabeled } from '../src/models.js'
import { createRepair } from '../src/repair.js'

const base = resolve(tmpdir())
let root: string
let repair: Awaited<ReturnType<typeof createRepair>>
const input = { path: 'index.html', before: unlabeled, after: labeled }
beforeEach(async () => {
  root = await mkdtemp(join(base, 'campus-qa-test-'))
  await writeFile(join(root, 'index.html'), unlabeled)
  repair = await createRepair(root)
})
afterEach(async () => {
  if (dirname(root) === base && basename(root).startsWith('campus-qa-test-')) {
    await rm(root, { recursive: true, force: true })
  }
})

it('uses exactly 20 model steps when the model keeps requesting tools', async () => {
  const model = mockModel(() => ({ tool: 'inspectSource', input: { path: 'index.html' } }))
  const result = await runAgent(model, repair, 'Inspect the fixture.')
  expect(result.stopReason).toBe('step-limit')
  expect(result.trace).toHaveLength(20)
  expect(model.doGenerateCalls).toHaveLength(20)
})

it('rejects invalid tool input without making a proposal', async () => {
  const model = mockModel((step) => step === 1 ? { tool: 'proposePatch', input: { path: 17 } } : undefined)
  const result = await runAgent(model, repair, 'Review the fixture.')
  expect(result.proposals).toEqual([])
  expect(await readFile(join(root, 'index.html'), 'utf8')).toBe(unlabeled)
})

it('reports model failures and bounds runtime', async () => {
  const broken = mockModel(() => { throw new Error('fixture model failure') })
  expect((await runAgent(broken, repair, 'Review the fixture.')).stopReason).toBe('model-or-tool-error')
  expect((await runAgent(qaMock(true), repair, 'Review the fixture.', { timeoutMs: 0 })).stopReason).toBe('timeout')
})

it('proposes a targeted patch without changing the file, then verifies an approved patch', async () => {
  const result = await runAgent(qaMock(true), repair, 'Inspect and propose a label.')
  const [proposal] = result.proposals
  expect(proposal.diff).toContain('Study topic')
  expect((await repair.inspect('index.html')).text).toBe(unlabeled)
  await expect(repair.apply(proposal.id)).rejects.toThrow('approval')
  expect(repair.decide(proposal.id, `approve ${proposal.id}`).state).toBe('approved')
  await repair.apply(proposal.id)
  expect(await repair.verify(proposal.id)).toEqual({ id: proposal.id, matchesApprovedText: true })
  await expect(repair.apply(proposal.id)).rejects.toThrow('approval')
})

it.each(['reject', 'approve', 'approve another-id'])('fails closed for %s', async (answer) => {
  const proposal = await repair.propose(input)
  expect(repair.decide(proposal.id, answer).state).toBe('rejected')
  await expect(repair.apply(proposal.id)).rejects.toThrow('approval')
  expect((await repair.inspect('index.html')).text).toBe(unlabeled)
})

it('denies model-issued mutation and invalid workspace paths', async () => {
  const proposal = await repair.propose(input)
  repair.decide(proposal.id, `approve ${proposal.id}`)
  await runAgent(mockModel((step) => step === 1 ? { tool: 'applyPatch', input: { id: proposal.id } } : undefined),
    repair, 'Review the proposed change.')
  expect((await repair.inspect('index.html')).text).toBe(unlabeled)
  await expect(repair.propose({ ...input, path: '../index.html' })).rejects.toThrow('denied')
  await expect(repair.inspect('credentials.ts')).rejects.toThrow('denied')
  const source = join(root, 'source')
  const alias = join(root, 'alias')
  await import('node:fs/promises').then(({ mkdir }) => mkdir(source))
  await symlink(source, alias, process.platform === 'win32' ? 'junction' : 'dir')
  expect((await lstat(alias)).isSymbolicLink()).toBe(true)
  await expect(repair.inspect('alias/index.html')).rejects.toThrow('denied')
})

it('refuses to apply when the approved context has changed', async () => {
  const proposal = await repair.propose(input)
  repair.decide(proposal.id, `approve ${proposal.id}`)
  await writeFile(join(root, 'index.html'), '<p>Changed separately</p>')
  await expect(repair.apply(proposal.id)).rejects.toThrow('stale')
  expect((await repair.inspect('index.html')).text).toBe('<p>Changed separately</p>')
})
