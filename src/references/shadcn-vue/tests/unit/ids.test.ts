import { afterEach, describe, expect, it, vi } from 'vitest'
import { claimId } from '../../src/components/base/form-container/core/ids.js'

describe('claimId', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps the framework id on the server, so hydration matches', () => {
    expect(claimId('v-0').id).toBe('v-0')
    expect(claimId('v-0').id).toBe('v-0')
  })

  it('suffixes an id already held by a live container in the same document', () => {
    vi.stubGlobal('window', globalThis)
    const first = claimId('v-1')
    const second = claimId('v-1')
    const third = claimId('v-1')
    expect([first.id, second.id, third.id]).toEqual(['v-1', 'v-1-2', 'v-1-3'])
    for (const claim of [first, second, third]) claim.release()
  })

  it('frees an id on release', () => {
    vi.stubGlobal('window', globalThis)
    claimId('v-2').release()
    const again = claimId('v-2')
    expect(again.id).toBe('v-2')
    again.release()
  })
})
