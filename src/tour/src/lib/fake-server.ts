/** A simulated API with latency, a chosen outcome, a record store and a records counter. */
import type { SubmitData } from '@form-container-spec/lit'

export type Outcome = 'succeed' | 'reject-email' | 'deny' | 'crash' | 'throw-raw' | 'hang'

export const OUTCOME_LABELS: Record<Outcome, string> = {
  succeed: 'succeed',
  'reject-email': 'reject the email',
  deny: 'deny',
  crash: 'crash',
  'throw-raw': 'throw raw',
  hang: 'hang 3s',
}

export const HANG_MS = 3000

export class ValidationError extends Error {
  readonly fields: Record<string, string>
  constructor(fields: Record<string, string>) {
    super('Validation failed')
    this.name = 'ValidationError'
    this.fields = fields
  }
}

export class DeniedError extends Error {
  constructor(message = 'Permission denied') {
    super(message)
    this.name = 'DeniedError'
  }
}

export interface PersonRecord {
  id: string
  name: string
  email: string
}

const RECORDS: Record<string, PersonRecord> = {
  ada: { id: 'ada', name: 'Ada Lovelace', email: 'ada@example.com' },
  grace: { id: 'grace', name: 'Grace Hopper', email: 'grace@example.com' },
  linus: { id: 'linus', name: 'Linus Torvalds', email: 'linus@example.com' },
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export class FakeServer extends EventTarget {
  latencyMs = 600
  /** Every successful save, newest last. */
  readonly saved: SubmitData[] = []
  #outcome: Outcome = 'succeed'
  #created = 0

  get outcome(): Outcome {
    return this.#outcome
  }

  set outcome(value: Outcome) {
    this.#outcome = value
    this.dispatchEvent(new Event('change'))
  }

  get created(): number {
    return this.#created
  }

  async save(data: SubmitData): Promise<{ id: number }> {
    const outcome = this.#outcome
    await delay(outcome === 'hang' ? HANG_MS : this.latencyMs)
    switch (outcome) {
      case 'reject-email':
        throw new ValidationError({ email: 'That email is already registered.' })
      case 'deny':
        throw new DeniedError()
      case 'crash':
      case 'throw-raw':
        throw new TypeError('Failed to fetch')
      default:
        this.#created++
        this.saved.push(data)
        this.dispatchEvent(new Event('change'))
        return { id: this.#created }
    }
  }

  async load(id: string): Promise<PersonRecord> {
    await delay(this.latencyMs)
    const record = RECORDS[id]
    if (!record) throw new Error(`No record ${id}`)
    return { ...record }
  }
}
