import { describe, expect, it } from 'vitest'
import { competencies, filterCompetencies, statusLabels } from '../src/evidence'
import type { EvidenceStatus } from '../src/evidence'

describe('portfolio evidence', () => {
  it('provides six distinct competency groups with source references and stable IDs', () => {
    expect(new Set(competencies.map((group) => group.id)).size).toBe(6)
    const evidence = competencies.flatMap((group) => group.evidence)
    expect(new Set(evidence.map((row) => row.id)).size).toBe(evidence.length)
    expect(evidence.every((row) => /^(ex\d\.\d\/|\.github\/)/.test(row.reference))).toBe(true)
    expect(new Set(evidence.map((row) => row.status))).toEqual(new Set(Object.keys(statusLabels)))
  })

  it('returns the complete portfolio with the default filter', () => {
    expect(filterCompetencies('', 'all')).toEqual(competencies)
  })

  it.each(Object.keys(statusLabels) as EvidenceStatus[])('returns only %s evidence', (status) => {
    const matches = filterCompetencies('', status).flatMap((group) => group.evidence)
    expect(matches.length).toBeGreaterThan(0)
    expect(matches.every((entry) => entry.status === status)).toBe(true)
  })

  it('combines search and status, ignoring Vietnamese diacritics and case', () => {
    const results = filterCompetencies('DUYET BAN VA', 'verified')
    expect(results.map((group) => group.id)).toEqual(['ai'])
    expect(results[0].evidence.map((row) => row.id)).toEqual(['approval'])
    expect(filterCompetencies('  eX2.1  ', 'all').map((group) => group.id)).toEqual(['mcp'])
  })

  it('returns an empty result for incompatible search and status', () => {
    expect(filterCompetencies('pusher live', 'verified')).toEqual([])
  })
})
