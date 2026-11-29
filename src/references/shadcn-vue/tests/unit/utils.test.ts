import { afterEach, describe, expect, it, vi } from 'vitest'
import { devWarn } from '../../src/components/base/form-container/core/dev.js'
import { cn } from '../../src/lib/utils.js'

describe('cn', () => {
  it('joins conditional classes', () => {
    expect(cn('a', false, null, undefined, { b: true, c: false }, ['d'])).toBe('a b d')
  })

  it('lets a later Tailwind class win over a conflicting earlier one', () => {
    expect(cn('p-2 text-sm', 'p-4')).toBe('text-sm p-4')
  })
})

describe('devWarn', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('warns with the library prefix outside production', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    devWarn('something is wrong')
    expect(warn).toHaveBeenCalledWith('[FormContainer] something is wrong')
  })

  it('stays silent in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    devWarn('something is wrong')
    expect(warn).not.toHaveBeenCalled()
  })
})
