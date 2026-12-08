import { ContainerMachine, type MachineHost } from '../../src/machine.js'
import type { CloseReason, RequestReason, SubmitDetails } from '../../src/types.js'

/** A MachineHost whose rendering is advanced by hand with `render()`. */
export class FakeHost implements MachineHost {
  preventClose = false
  closeOnSuccessValue = true
  debounce = 300
  closeStart: ((reason: RequestReason) => unknown) | undefined
  submitImpl: (data: unknown) => unknown = () => undefined
  /** Dirty inactivity: off unless a test sets a duration. */
  inactivityMs: number | undefined
  inactivityListener = true

  /** The "form": the current values, and the captured baseline. */
  values = 'initial'
  baseline: string | undefined

  readonly log: string[] = []
  /** The submit details of every submission. */
  readonly details: SubmitDetails[] = []
  private queue: Array<() => void> = []

  preventCloseWhenDirty = () => this.preventClose
  closeOnSuccess = () => this.closeOnSuccessValue
  debounceMs = () => this.debounce
  hasCloseStart = () => this.closeStart !== undefined
  dirtyInactivityMs = () => this.inactivityMs
  hasDirtyInactivity = () => this.inactivityListener
  notifyDirtyInactivity(): void {
    this.log.push('inactivity')
  }
  callCloseStart(reason: RequestReason): unknown {
    this.log.push(`closeStart:${reason}`)
    return this.closeStart?.(reason)
  }
  /** Makes `collectData` throw, as a throwing `getValues` does (spec §6, Custom Form Values). */
  collectThrows = false
  collectData(): unknown {
    this.log.push('collect')
    if (this.collectThrows) throw new Error('values unavailable')
    return { value: this.values }
  }
  callSubmit(data: unknown, details: SubmitDetails): unknown {
    this.details.push(details)
    this.log.push('submit')
    return this.submitImpl(data)
  }
  requestOpenChange(reason: CloseReason): void {
    this.log.push(`openChange:${reason}`)
  }
  notifyDirty(isDirty: boolean): void {
    this.log.push(`dirty:${isDirty}`)
  }
  captureBaseline(): boolean {
    this.log.push('capture')
    this.baseline = this.values
    return true
  }
  computeDirty = () => this.values !== this.baseline
  afterRender(task: () => void): void {
    this.queue.push(task)
  }
  opening(): void {
    this.log.push('opening')
  }
  restarting(): void {
    this.log.push('restarting')
  }
  beginExit(): void {
    this.log.push('beginExit')
  }
  closed(): void {
    this.log.push('closed')
  }
  changed(): void {}

  /** Applies pending renders. */
  render(): void {
    while (this.queue.length) this.queue.shift()!()
  }

  count(entry: string): number {
    return this.log.filter((item) => item === entry).length
  }
}

export function opened(configure?: (host: FakeHost) => void) {
  const host = new FakeHost()
  configure?.(host)
  const machine = new ContainerMachine(host)
  machine.setOpen(true)
  host.render()
  host.log.length = 0
  return { host, machine }
}

/** A promise with its resolvers. */
export function deferred<T = unknown>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** Lets promise reactions run. */
export async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}
