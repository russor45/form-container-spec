import type { Adapter, Browser, Level, Runner } from './adapter.js'
import { createContext, type Context } from './context.js'
import { dirty } from './suites/dirty.js'
import { focus } from './suites/focus.js'
import { inactivity } from './suites/inactivity.js'
import { lazy } from './suites/lazy.js'
import { lifecycle } from './suites/lifecycle.js'
import { positions } from './suites/positions.js'
import { restart } from './suites/restart.js'
import { responsive } from './suites/responsive.js'
import { semantics } from './suites/semantics.js'
import { slots } from './suites/slots.js'
import { submission } from './suites/submission.js'
import { values } from './suites/values.js'

export * from './adapter.js'
export * from './nodes.js'
export { requirements, type Requirement } from './requirements.js'

export interface ConformanceOptions {
  adapter: Adapter
  runner: Runner
  browser: Browser
  /** Which levels to run. MUST results are blocking; SHOULD results are advisory. */
  levels?: Level[]
}

const suites: Array<[string, (ctx: Context) => void]> = [
  ['positions', positions],
  ['semantics', semantics],
  ['focus', focus],
  ['lifecycle', lifecycle],
  ['submission', submission],
  ['dirty', dirty],
  ['inactivity', inactivity],
  ['values', values],
  ['restart', restart],
  ['slots', slots],
  ['responsive', responsive],
  ['lazy', lazy],
]

export function runConformance({ adapter, runner, browser, levels = ['MUST', 'SHOULD'] }: ConformanceOptions): void {
  const ctx = createContext({ adapter, runner, browser, levels })
  runner.describe(`FCS conformance: ${adapter.name}`, () => {
    runner.beforeEach(ctx.setup)
    runner.afterEach(ctx.teardown)
    for (const [name, suite] of suites) runner.describe(name, () => suite(ctx))
  })
}
