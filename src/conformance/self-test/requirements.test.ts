import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { requirements } from '../src/requirements.js'
import { analyse } from '../scripts/coverage.mjs'

const catalog = [
  { id: 'A', section: '8', level: 'MUST', summary: 'a', check: 'auto' },
  { id: 'B', section: '8', level: 'SHOULD', summary: 'b', check: 'auto' },
  { id: 'C', section: '8', level: 'MUST', summary: 'c', check: 'manual' },
] as const

describe('the requirements catalog', () => {
  it('has unique IDs that name their section', () => {
    const ids = requirements.map((r) => r.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    for (const { id, section } of requirements) {
      expect(id.startsWith(`FCP-${section}-`), id).toBe(true)
    }
  })

  it('covers every normative section from 3 to 11', () => {
    expect([...new Set(requirements.map((r) => r.section))].sort())
      .toEqual(['10', '10.1', '11', '3', '4', '5', '6', '7', '8', '8.1', '9'])
  })
})

describe('coverage analysis', () => {
  const source = (text: string) => [{ file: 'x.ts', text }]

  it('accepts a catalog whose automated requirements all have tests', () => {
    const { problems, tests } = analyse(catalog, source(
      "req('A', 'MUST', () => {})\nreq('B', 'SHOULD', `at ${position}`, async () => {})",
    ))
    expect(problems).toEqual([])
    expect(tests.get('A')).toEqual(['a'])
    expect(tests.get('B')).toEqual(['b (at ${position})'])
  })

  it('reports an automated requirement without a test', () => {
    expect(analyse(catalog, source("req('A', 'MUST', () => {})")).problems)
      .toEqual(['B is automated but has no test'])
  })

  it('reports an unknown ID and a level that differs from the catalog', () => {
    expect(analyse(catalog, source(
      "req('A', 'SHOULD', fn)\nreq('B', 'SHOULD', fn)\nreq('Z', 'MUST', fn)",
    )).problems).toEqual([
      'x.ts: A is tested as SHOULD but the catalog says MUST',
      'x.ts: unknown requirement ID Z',
    ])
  })

  it('reports a test registered for a requirement that is not automated', () => {
    expect(analyse(catalog, source(
      "req('A', 'MUST', fn)\nreq('B', 'SHOULD', fn)\nreq('C', 'MUST', fn)",
    )).problems).toEqual(['x.ts: C is catalogued as manual but has a test'])
  })

  it('passes on the real suite', () => {
    const script = fileURLToPath(new URL('../scripts/check-coverage.mjs', import.meta.url))
    expect(() => execFileSync(process.execPath, [script, '--no-write'], { stdio: 'pipe' })).not.toThrow()
  })
})
