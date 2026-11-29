// `process.env.NODE_ENV` rather than `import.meta.env.DEV`: Vite's library build replaces the
// latter with `false`, which would strip every warning from the published package.
declare const process: { env: { NODE_ENV?: string } }

export function isDev(): boolean {
  return process.env.NODE_ENV !== 'production'
}

/** Development-only warning about a consumer mistake. */
export function devWarn(message: string): void {
  if (isDev()) console.warn(`[FormContainer] ${message}`)
}
