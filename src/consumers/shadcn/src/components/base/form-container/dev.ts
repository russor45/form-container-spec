declare const process: { env: { NODE_ENV?: string } }

export function isDev(): boolean {
  return process.env.NODE_ENV !== 'production'
}

/** Development-only warning about a consumer mistake. */
export function devWarn(message: string): void {
  if (isDev()) console.warn(`[FormContainer] ${message}`)
}
