import { afterEach, beforeEach, expect, vi } from 'vitest'
import { page } from 'vitest/browser'
import { consoleMessages } from './console.js'
import { unmountAll } from './harness.js'
import '../../playground/styles.css'

beforeEach(async () => {
  consoleMessages.length = 0
  for (const method of ['warn', 'error'] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      consoleMessages.push(args.map(String).join(' '))
    })
  }
  await page.viewport(1280, 800)
})

afterEach(async () => {
  await unmountAll()
  // Every warning or error must have been claimed with `expectMessage`.
  const unexpected = consoleMessages.splice(0)
  vi.restoreAllMocks()
  expect(unexpected).toEqual([])
})
