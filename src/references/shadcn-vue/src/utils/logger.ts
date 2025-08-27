// app/utils/logger.ts
/**
 * Simple logger utility for server-side logging.
 * Logs messages and optional metadata.
 * In production, logs to console as info; in development, logs with more detail.
 */

export function log(message: string, meta?: Record<string, unknown>): void {
  if (process.env.NODE_ENV === 'production') {
    // Production: minimal logging

    console.info(`[LOG] ${message}`)
  } else {
    // Development: detailed logging

    console.info(`[LOG] ${message}`, meta ?? '')
  }
}
