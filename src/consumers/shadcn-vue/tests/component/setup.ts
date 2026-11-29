import { afterEach, beforeEach, expect, vi } from 'vitest'
import { page } from 'vitest/browser'
import { consoleMessages } from './console.js'
import '../../src/style.css'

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
  // Let focus scopes finish their deferred cleanup before the document is emptied.
  await new Promise((resolve) => setTimeout(resolve, 10))
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  // Every warning or error must have been claimed with `expectMessage`.
  const unexpected = consoleMessages.splice(0)
  vi.restoreAllMocks()
  expect(unexpected).toEqual([])
})
