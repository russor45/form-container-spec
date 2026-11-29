import type { MachineSnapshot } from './machine.js'

export interface SnapshotStore {
  /** Reads are always current. Writes notify subscribers. */
  readonly snapshot: MachineSnapshot
  subscribe: (listener: () => void) => () => void
  /** Increments on every change, for `useSyncExternalStore`. */
  getVersion: () => number
  /** Applies `update` at once, but tells subscribers in a later task. */
  defer: (update: () => void) => void
}

/** Makes the machine's snapshot observable by React, without the machine knowing. */
export function createSnapshotStore(): SnapshotStore {
  const values: MachineSnapshot = {
    state: 'closed',
    isDirty: false,
    isSubmitting: false,
    submitResult: null,
    openingId: 0,
  }
  const listeners = new Set<() => void>()
  let version = 0
  let deferring = false
  let scheduled = false

  const notify = (): void => {
    for (const listener of listeners) listener()
  }

  const snapshot = {} as MachineSnapshot
  for (const key of Object.keys(values) as (keyof MachineSnapshot)[]) {
    Object.defineProperty(snapshot, key, {
      enumerable: true,
      get: () => values[key],
      set: (value: never) => {
        if (Object.is(values[key], value)) return
        values[key] = value
        version++
        if (!deferring) notify()
        else if (!scheduled) {
          scheduled = true
          setTimeout(() => {
            scheduled = false
            notify()
          }, 0)
        }
      },
    })
  }

  return {
    snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    getVersion: () => version,
    defer(update) {
      deferring = true
      try {
        update()
      } finally {
        deferring = false
      }
    },
  }
}
