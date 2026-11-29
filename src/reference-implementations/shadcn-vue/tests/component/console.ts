import { expect } from 'vitest'

/** Warnings and errors logged during the current test. */
export const consoleMessages: string[] = []

/** Asserts that a matching message was logged, and claims every message that matches. */
export function expectMessage(pattern: RegExp): void {
  expect(consoleMessages.some((message) => pattern.test(message)), `no console message matching ${pattern}`).toBe(true)
  for (let i = consoleMessages.length - 1; i >= 0; i--) {
    if (pattern.test(consoleMessages[i]!)) consoleMessages.splice(i, 1)
  }
}
