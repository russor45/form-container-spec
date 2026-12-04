import type { TemplateResult } from 'lit'
import type { FakeServer } from './fake-server.ts'
import type { LogEntry, Observer, Snapshot } from './observe.ts'

export interface Step {
  text: string
  done?: (log: readonly LogEntry[], snap: Snapshot) => boolean
}

export interface DemoContext {
  server: FakeServer
  setObserver(observer: Observer): void
}

export interface Lesson {
  /** The anchor id, for example 'double-submit'. */
  slug: string
  number: number
  /** The problem headline. */
  title: string
  why: string
  steps: Step[]
  demo: (ctx: DemoContext) => TemplateResult
  whatHappened: string
  /** Illustrative React-like code; `highlight` holds 1-based line numbers. */
  code: { source: string; highlight: number[] }
  spec: { label: string; href: string }
  /** Further spec sections. */
  more?: Array<{ label: string; href: string }>
  /** Settings the inspector shows beside the state, for example a timer duration. */
  settings?: Array<[string, string]>
  /** The sandbox has no steps, comparison or "What happened". */
  bare?: boolean
}
