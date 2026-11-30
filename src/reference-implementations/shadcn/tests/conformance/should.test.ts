/** Advisory: the SHOULD requirements of the specification. */
import { runConformance } from '@form-container-protocol/conformance'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { adapter } from './adapter.js'

runConformance({
  adapter,
  runner: { describe, it, expect, beforeEach, afterEach, vi },
  browser: { page, userEvent },
  levels: ['SHOULD'],
})
