export interface DirtyNotifier {
  /** Reports the current `isDirty`. */
  update(isDirty: boolean): void
  /** The baseline was recaptured: `isDirty` is now `false`. */
  recapture(): void
  /** Drops any pending notification. */
  cancel(): void
}

/** `onDirtyChange` timing and de-duplication (protocol §8, Dirty Tracking). */
export function createDirtyNotifier(
  notify: (isDirty: boolean) => void,
  debounceMs: () => number,
): DirtyNotifier {
  let current = false
  let lastNotified = false
  let timer: ReturnType<typeof setTimeout> | undefined

  const cancel = (): void => {
    clearTimeout(timer)
    timer = undefined
  }

  const send = (value: boolean): void => {
    lastNotified = value
    notify(value)
  }

  return {
    update(isDirty) {
      // A pending timer already covers an unchanged value; a cancelled one must be rescheduled.
      if (isDirty === current && (timer !== undefined || isDirty === lastNotified)) return
      current = isDirty
      cancel()
      if (isDirty === lastNotified) return
      timer = setTimeout(() => {
        timer = undefined
        send(current)
      }, debounceMs())
    },
    recapture() {
      cancel()
      current = false
      if (lastNotified) send(false)
    },
    cancel,
  }
}
