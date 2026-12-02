// Angular's own packages are published partially compiled. A production build links them ahead of time; in
// tests they are compiled on first use, which needs the compiler. The application stays ahead of time.
import '@angular/compiler'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { page } from 'vitest/browser'
import { consoleMessages } from './console.js'
import '../../src/styles.css'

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
  // Let pending timers and animation frames finish before the document is emptied.
  await new Promise((resolve) => setTimeout(resolve, 10))
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  // Every warning or error must have been claimed with `expectMessage`.
  const unexpected = consoleMessages.splice(0)
  vi.restoreAllMocks()
  expect(unexpected).toEqual([])
})
