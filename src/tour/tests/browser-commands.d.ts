declare module 'vitest/browser' {
  interface BrowserCommands {
    setReducedMotion(reduce: boolean): Promise<void>
  }
}
export {}
