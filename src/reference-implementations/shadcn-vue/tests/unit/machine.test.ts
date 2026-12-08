import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toSubmitData, valuesEqual, type FormEntries } from '../../registry/new-york-v4/ui/form-container/formValues.js'
import { createFormContainerMachine } from '../../registry/new-york-v4/ui/form-container/machine.js'
import type { CloseRequestReason, FormValues, SubmitDetails } from '../../registry/new-york-v4/ui/form-container/types.js'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const flushPromises = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}

function setup() {
  const config = {
    closeOnSuccess: true,
    preventCloseWhenDirty: false,
    debounceMs: 100,
    dirtyInactivityMs: 1000 as number | undefined,
  }
  const inactivity = { handler: undefined as (() => void) | undefined }
  const world = {
    values: [['name', 'Ada']] as FormEntries,
    rendered: [] as Array<() => void>,
    ready: [] as Array<() => void>,
    log: [] as string[],
  }
  const onSubmit = vi.fn<(data: FormValues, details: SubmitDetails) => unknown>()
  const closeStart = { handler: undefined as ((reason: CloseRequestReason) => unknown) | undefined }

  const effects = {
    emitOpenChange: vi.fn((reason: string) => void world.log.push(`openChange:${reason}`)),
    emitDirtyChange: vi.fn(),
    emitCloseComplete: vi.fn(),
    callOnSubmit: onSubmit,
    closeStartHandler: () => closeStart.handler,
    dirtyInactivityHandler: () => inactivity.handler,
    captureValues: vi.fn((purpose: 'baseline' | 'current' | 'submit'): unknown => {
      world.log.push(purpose === 'baseline' ? 'capture' : `read:${purpose}`)
      return world.values.map((entry): [string, FormDataEntryValue] => [...entry])
    }),
    compareValues: vi.fn((a: unknown, b: unknown): boolean => valuesEqual(a as FormEntries, b as FormEntries)),
    toSubmitData: vi.fn((values: unknown) => toSubmitData((values ?? []) as FormEntries)),
    afterRender: (fn: () => void) => void world.rendered.push(fn),
    whenContentReady: (fn: () => void) => void world.ready.push(fn),
    moveFocus: vi.fn(),
    restarting: vi.fn(),
  }

  const machine = createFormContainerMachine(effects, {
    closeOnSuccess: () => config.closeOnSuccess,
    preventCloseWhenDirty: () => config.preventCloseWhenDirty,
    debounceMs: () => config.debounceMs,
    dirtyInactivityMs: () => config.dirtyInactivityMs,
    genericError: () => 'Generic failure',
  })

  const flush = (): void => {
    for (const queue of [world.ready, world.rendered]) {
      for (const fn of queue.splice(0)) fn()
    }
  }
  const openNow = (): void => {
    machine.setOpen(true)
    flush()
  }
  const type = (value: string): void => {
    world.values = [['name', value]]
    machine.updateDirty()
  }

  return {
    machine,
    snapshot: machine.snapshot,
    config,
    world,
    onSubmit,
    closeStart,
    inactivity,
    effects,
    flush,
    openNow,
    type,
  }
}

describe('machine', () => {
  let t: ReturnType<typeof setup>

  beforeEach(() => {
    vi.useFakeTimers()
    t = setup()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('opening (#1) and mount', () => {
    it('starts closed', () => {
      expect(t.snapshot).toMatchObject({ state: 'closed', isDirty: false, isSubmitting: false, submitResult: null })
    })

    it('mounting open applies #1 without firing a callback', () => {
      t.machine.mount(true)
      t.flush()
      expect(t.snapshot.state).toBe('idle')
      expect(t.effects.captureValues).toHaveBeenCalledOnce()
      expect(t.effects.moveFocus).toHaveBeenCalledOnce()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
      expect(t.effects.emitDirtyChange).not.toHaveBeenCalled()
      expect(t.effects.emitCloseComplete).not.toHaveBeenCalled()
    })

    it('mounting closed stays closed', () => {
      t.machine.mount(false)
      expect(t.snapshot.state).toBe('closed')
    })

    it('captures the baseline and moves focus only after the content is ready', () => {
      t.machine.setOpen(true)
      expect(t.effects.captureValues).not.toHaveBeenCalled()
      t.world.values = [['name', 'rendered']]
      t.flush()
      t.machine.updateDirty()
      expect(t.snapshot.isDirty).toBe(false)
    })

    it('numbers each opening', () => {
      t.openNow()
      const first = t.snapshot.openingId
      t.machine.setOpen(false)
      t.openNow()
      expect(t.snapshot.openingId).toBe(first + 1)
    })

    it('skips the initial capture when closed before the content was ready', () => {
      t.machine.setOpen(true)
      t.machine.setOpen(false)
      t.flush()
      expect(t.effects.captureValues).not.toHaveBeenCalled()
      expect(t.effects.moveFocus).not.toHaveBeenCalled()
    })
  })

  describe('dirty tracking', () => {
    beforeEach(() => t.openNow())

    it('updates isDirty synchronously and back to false on revert', () => {
      t.type('Grace')
      expect(t.snapshot.isDirty).toBe(true)
      t.type('Ada')
      expect(t.snapshot.isDirty).toBe(false)
    })

    it('notifies onDirtyChange after the debounce', () => {
      t.type('Grace')
      expect(t.effects.emitDirtyChange).not.toHaveBeenCalled()
      vi.advanceTimersByTime(100)
      expect(t.effects.emitDirtyChange.mock.calls).toEqual([[true]])
    })

    it('cancels a pending notification on entering closing', () => {
      t.type('Grace')
      t.machine.setOpen(false)
      vi.advanceTimersByTime(500)
      expect(t.effects.emitDirtyChange).not.toHaveBeenCalled()
    })

    it('ignores value changes while closing', () => {
      t.machine.setOpen(false)
      t.type('Grace')
      expect(t.snapshot.isDirty).toBe(false)
    })

    it('tells a consumer who closed while dirty that the next opening is clean', () => {
      t.type('Grace')
      vi.advanceTimersByTime(100)
      t.machine.setOpen(false)
      t.openNow()
      expect(t.effects.emitDirtyChange.mock.calls).toEqual([[true], [false]])
    })
  })

  describe('resetDirtyBaseline', () => {
    beforeEach(() => t.openNow())

    it('recaptures after pending renders and notifies false immediately', () => {
      t.type('Grace')
      vi.advanceTimersByTime(100)
      t.machine.resetDirtyBaseline()
      expect(t.snapshot.isDirty).toBe(true)
      t.world.values = [['name', 'Loaded']]
      t.flush()
      expect(t.snapshot.isDirty).toBe(false)
      expect(t.effects.emitDirtyChange.mock.calls).toEqual([[true], [false]])
      t.machine.updateDirty()
      expect(t.snapshot.isDirty).toBe(false)
    })

    it('takes effect in confirmingClose', () => {
      t.closeStart.handler = () => new Promise(() => {})
      t.type('Grace')
      t.machine.closeRequest('cancel')
      t.machine.resetDirtyBaseline()
      t.flush()
      expect(t.snapshot.isDirty).toBe(false)
    })

    it('is ignored while submitting', () => {
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      t.type('Grace')
      t.machine.submit()
      t.machine.resetDirtyBaseline()
      t.flush()
      expect(t.snapshot.isDirty).toBe(true)
    })

    it('is ignored in closing and closed', () => {
      t.machine.setOpen(false)
      t.effects.captureValues.mockClear()
      t.machine.resetDirtyBaseline()
      t.machine.exitComplete()
      t.machine.resetDirtyBaseline()
      t.flush()
      expect(t.effects.captureValues).not.toHaveBeenCalled()
    })

    it('skips a deferred capture if a submission started first', () => {
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      t.type('Grace')
      t.machine.resetDirtyBaseline()
      t.machine.submit()
      t.flush()
      expect(t.snapshot.isDirty).toBe(true)
    })

    it('skips a deferred capture from an earlier opening', () => {
      t.machine.resetDirtyBaseline()
      t.machine.setOpen(false)
      t.machine.setOpen(true)
      t.effects.captureValues.mockClear()
      t.flush()
      expect(t.effects.captureValues).toHaveBeenCalledOnce()
    })
  })

  describe('submission (#2)', () => {
    beforeEach(() => t.openNow())

    it('enters submitting and passes the submit data', () => {
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      expect(t.machine.submit()).toBe(true)
      expect(t.snapshot).toMatchObject({ state: 'submitting', isSubmitting: true, submitResult: null })
      expect(t.onSubmit).toHaveBeenCalledWith({ name: 'Ada' }, { submitter: null })
    })

    it('passes the submitter in the submit details', () => {
      const submitter = {} as HTMLElement
      t.machine.submit(submitter)
      expect(t.onSubmit.mock.calls[0]![1]!.submitter).toBe(submitter)
    })

    it('clears the previous result', async () => {
      t.onSubmit.mockReturnValueOnce({ status: 'blocked', reason: 'no' }).mockReturnValue(new Promise(() => {}))
      t.machine.submit()
      t.machine.submit()
      expect(t.snapshot.submitResult).toBeNull()
    })

    it.each(['closed', 'submitting', 'confirmingClose', 'closing'] as const)('is ignored in %s', (state) => {
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      t.closeStart.handler = () => new Promise(() => {})
      if (state === 'submitting') t.machine.submit()
      if (state === 'confirmingClose') t.machine.closeRequest('cancel')
      if (state === 'closing' || state === 'closed') t.machine.setOpen(false)
      if (state === 'closed') t.machine.exitComplete()
      t.onSubmit.mockClear()
      expect(t.machine.submit()).toBe(false)
      expect(t.onSubmit).not.toHaveBeenCalled()
      expect(t.snapshot.state).toBe(state)
    })
  })

  describe('result handling (#8–#10)', () => {
    beforeEach(() => t.openNow())

    const settle = async (outcome: unknown): Promise<void> => {
      t.onSubmit.mockReturnValue(Promise.resolve(outcome))
      t.type('Grace')
      t.machine.submit()
      await flushPromises()
    }

    it('#8 sets the result, recaptures after render, then requests close with success', async () => {
      await settle({ status: 'success', data: 1 })
      expect(t.snapshot).toMatchObject({ state: 'idle', isSubmitting: false, submitResult: { status: 'success', data: 1 } })
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
      t.world.log.length = 0
      t.flush()
      expect(t.world.log).toEqual(['capture', 'openChange:success'])
      expect(t.snapshot).toMatchObject({ state: 'idle', isDirty: false })
    })

    it('#9 recaptures without requesting close when closeOnSuccess is false', async () => {
      t.config.closeOnSuccess = false
      await settle({ status: 'success' })
      t.flush()
      expect(t.snapshot.isDirty).toBe(false)
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it('#8 does not evaluate close guards', async () => {
      t.config.preventCloseWhenDirty = true
      t.closeStart.handler = vi.fn(() => false)
      await settle(undefined)
      t.flush()
      expect(t.effects.emitOpenChange).toHaveBeenCalledWith('success')
      expect(t.closeStart.handler).not.toHaveBeenCalled()
    })

    it('captures consumer changes made before the settlement', async () => {
      t.config.closeOnSuccess = false
      await settle({ status: 'success' })
      t.world.values = [['name', 'cleared']]
      t.flush()
      t.machine.updateDirty()
      expect(t.snapshot.isDirty).toBe(false)
    })

    it.each([
      ['a close request is being confirmed', () => {
        t.closeStart.handler = () => new Promise(() => {})
        t.machine.closeRequest('cancel')
      }],
      ['a close request was confirmed and refused', () => {
        t.closeStart.handler = () => false
        t.machine.closeRequest('cancel')
      }],
      ['another submission started', () => {
        t.onSubmit.mockReturnValue(new Promise(() => {}))
        t.machine.submit()
      }],
      ['the container closed', () => t.machine.setOpen(false)],
      ['the container reopened', () => {
        t.machine.setOpen(false)
        t.machine.setOpen(true)
      }],
    ])('skips the deferred capture and success call when %s first', async (_, interrupt) => {
      await settle({ status: 'success' })
      interrupt()
      t.flush()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalledWith('success')
    })

    it.each([
      [{ status: 'error', errors: { global: ['bad'] } }],
      [{ status: 'blocked', reason: 'no' }],
    ])('#10 stays open and dirty for %o', async (result) => {
      await settle(result)
      t.flush()
      expect(t.snapshot).toMatchObject({ state: 'idle', isSubmitting: false, isDirty: true, submitResult: result })
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it('normalizes a missing errors object', async () => {
      await settle({ status: 'error' })
      expect(t.snapshot.submitResult).toEqual({ status: 'error', errors: {} })
    })

    it('treats undefined as success', async () => {
      await settle(undefined)
      expect(t.snapshot.submitResult).toEqual({ status: 'success' })
    })

    it('treats null as success without a warning', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      await settle(null)
      expect(t.snapshot.submitResult).toEqual({ status: 'success' })
      expect(warn).not.toHaveBeenCalled()
    })

    it.each([[true], ['ok'], [0], [{}], [{ status: 200 }], [{ status: 'nope' }]])(
      'treats %o as the generic error and warns',
      async (outcome) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        await settle(outcome)
        t.flush()
        expect(t.snapshot).toMatchObject({ state: 'idle', isDirty: true })
        expect(t.snapshot.submitResult).toEqual({ status: 'error', errors: { global: ['Generic failure'] } })
        expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
        expect(warn).toHaveBeenCalledOnce()
      },
    )

    it('applies a synchronous result', () => {
      t.onSubmit.mockReturnValue({ status: 'blocked', reason: 'no' })
      t.machine.submit()
      expect(t.snapshot).toMatchObject({ state: 'idle', isSubmitting: false })
    })

    it('turns a synchronous throw into the generic error without the exception text', () => {
      t.onSubmit.mockImplementation(() => {
        throw new Error('secret stack detail')
      })
      expect(() => t.machine.submit()).not.toThrow()
      expect(t.snapshot.submitResult).toEqual({ status: 'error', errors: { global: ['Generic failure'] } })
    })

    it('turns a rejection into the generic error', async () => {
      t.onSubmit.mockReturnValue(Promise.reject(new Error('secret')))
      t.machine.submit()
      await flushPromises()
      expect(t.snapshot.submitResult).toEqual({ status: 'error', errors: { global: ['Generic failure'] } })
      expect(t.snapshot.state).toBe('idle')
    })

    it('does not throw when a callback throws during settlement', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      t.effects.emitOpenChange.mockImplementation(() => {
        throw new Error('consumer bug')
      })
      await settle(undefined)
      expect(() => t.flush()).not.toThrow()
      expect(error).toHaveBeenCalled()
    })
  })

  describe('submission tracking', () => {
    let first: ReturnType<typeof deferred<unknown>>

    beforeEach(() => {
      t.openNow()
      first = deferred()
      t.onSubmit.mockReturnValue(first.promise)
      t.type('Grace')
      t.machine.submit()
    })

    it.each(['closing', 'closed'] as const)('a late settlement in %s only clears isSubmitting', async (state) => {
      t.machine.setOpen(false)
      if (state === 'closed') t.machine.exitComplete()
      expect(t.snapshot.isSubmitting).toBe(true)
      first.resolve({ status: 'success' })
      await flushPromises()
      t.flush()
      expect(t.snapshot).toMatchObject({ state, isSubmitting: false, submitResult: null, isDirty: true })
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it.each(['#1', '#13'])('reopening via %s discards the submission', async (via) => {
      t.machine.setOpen(false)
      if (via === '#1') t.machine.exitComplete()
      t.openNow()
      expect(t.snapshot).toMatchObject({ state: 'idle', isSubmitting: false, submitResult: null, isDirty: false })
      t.type('Hopper')
      first.resolve({ status: 'success' })
      await flushPromises()
      t.flush()
      expect(t.snapshot).toMatchObject({ isDirty: true, submitResult: null })
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it('a discarded settlement does not end the next submission', async () => {
      t.machine.setOpen(false)
      t.openNow()
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      t.machine.submit()
      first.resolve(undefined)
      await flushPromises()
      expect(t.snapshot).toMatchObject({ state: 'submitting', isSubmitting: true, submitResult: null })
    })

    it.each(['resolve', 'reject'] as const)('a %s after unmount changes nothing and does not throw', async (how) => {
      t.machine.unmount()
      first[how](undefined)
      await flushPromises()
      t.flush()
      expect(t.snapshot.isSubmitting).toBe(true)
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })
  })

  describe('close requests (#3–#7)', () => {
    beforeEach(() => t.openNow())

    it('#3 rejects a request while dirty and guarded', () => {
      t.config.preventCloseWhenDirty = true
      t.closeStart.handler = vi.fn(() => true)
      t.type('Grace')
      t.machine.closeRequest('escape')
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
      expect(t.closeStart.handler).not.toHaveBeenCalled()
      expect(t.snapshot.state).toBe('idle')
    })

    it('#3 does not reject a clean form', () => {
      t.config.preventCloseWhenDirty = true
      t.machine.closeRequest('outside')
      expect(t.effects.emitOpenChange).toHaveBeenCalledWith('outside')
    })

    it.each(['cancel', 'escape', 'outside', 'close-button'] as const)('#4 emits %s and stays idle', (reason) => {
      t.machine.closeRequest(reason)
      expect(t.effects.emitOpenChange.mock.calls).toEqual([[reason]])
      expect(t.snapshot.state).toBe('idle')
    })

    it('#5 asks onCloseStart and waits', () => {
      t.closeStart.handler = vi.fn(() => new Promise(() => {}))
      t.machine.closeRequest('close-button')
      expect(t.closeStart.handler).toHaveBeenCalledWith('close-button')
      expect(t.snapshot.state).toBe('confirmingClose')
    })

    it.each([[true], [undefined], [0], [null]])('#6 emits when the answer is %o', async (answer) => {
      t.closeStart.handler = () => Promise.resolve(answer)
      t.machine.closeRequest('cancel')
      await flushPromises()
      expect(t.effects.emitOpenChange).toHaveBeenCalledWith('cancel')
      expect(t.snapshot.state).toBe('idle')
    })

    it('#6 accepts a synchronous answer', () => {
      t.closeStart.handler = () => true
      t.machine.closeRequest('cancel')
      expect(t.effects.emitOpenChange).toHaveBeenCalledWith('cancel')
      expect(t.snapshot.state).toBe('idle')
    })

    it.each([
      ['returns false', () => false],
      ['resolves false', () => Promise.resolve(false)],
      ['throws', () => {
        throw new Error('x')
      }],
      ['rejects', () => Promise.reject(new Error('x'))],
    ])('#7 returns to idle when onCloseStart %s', async (_, handler) => {
      t.closeStart.handler = handler
      t.machine.closeRequest('cancel')
      await flushPromises()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
      expect(t.snapshot.state).toBe('idle')
    })

    it.each(['submitting', 'confirmingClose', 'closing', 'closed'] as const)('rejects requests in %s', (state) => {
      const handler = vi.fn(() => new Promise(() => {}))
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      if (state === 'submitting') t.machine.submit()
      if (state === 'confirmingClose') {
        t.closeStart.handler = handler
        t.machine.closeRequest('cancel')
        handler.mockClear()
      }
      if (state === 'closing' || state === 'closed') t.machine.setOpen(false)
      if (state === 'closed') t.machine.exitComplete()
      t.closeStart.handler = handler
      t.machine.closeRequest('escape')
      expect(handler).not.toHaveBeenCalled()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
      expect(t.snapshot.state).toBe(state)
    })

    it('ignores an answer that arrives after the container closed', async () => {
      const answer = deferred<boolean>()
      t.closeStart.handler = () => answer.promise
      t.machine.closeRequest('cancel')
      t.machine.setOpen(false)
      answer.resolve(true)
      await flushPromises()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
      expect(t.snapshot.state).toBe('closing')
    })

    it('ignores a stale answer while a newer request is being confirmed', async () => {
      const stale = deferred<boolean>()
      t.closeStart.handler = () => stale.promise
      t.machine.closeRequest('cancel')
      t.machine.setOpen(false)
      t.openNow()
      t.closeStart.handler = () => new Promise(() => {})
      t.machine.closeRequest('escape')
      stale.resolve(true)
      await flushPromises()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
      expect(t.snapshot.state).toBe('confirmingClose')
    })

    it('ignores an answer after unmount', async () => {
      const answer = deferred<boolean>()
      t.closeStart.handler = () => answer.promise
      t.machine.closeRequest('cancel')
      t.machine.unmount()
      answer.resolve(true)
      await flushPromises()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it('requestClose accepts cancel and close-button only', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      t.machine.requestClose('cancel')
      t.machine.requestClose('close-button')
      t.machine.requestClose('success' as never)
      t.machine.requestClose('escape' as never)
      expect(t.effects.emitOpenChange.mock.calls).toEqual([['cancel'], ['close-button']])
      expect(warn).toHaveBeenCalledTimes(2)
    })
  })

  describe('dirty inactivity', () => {
    let notify: ReturnType<typeof vi.fn<() => void>>

    beforeEach(() => {
      notify = vi.fn<() => void>()
      t.inactivity.handler = notify
      t.openNow()
    })

    const quiet = (ms = 5000): void => {
      vi.advanceTimersByTime(ms)
      expect(notify).not.toHaveBeenCalled()
    }
    /** The call comes after exactly the full duration from now. */
    const callsAfterFullDuration = (): void => {
      quiet(999)
      vi.advanceTimersByTime(1)
      expect(notify).toHaveBeenCalledTimes(1)
    }

    it('calls once, with no arguments, after the full duration', () => {
      t.type('Grace')
      callsAfterFullDuration()
      vi.advanceTimersByTime(5000)
      expect(notify.mock.calls).toEqual([[]])
    })

    it('changes nothing when it fires', () => {
      t.type('Grace')
      const before = { ...t.snapshot }
      vi.advanceTimersByTime(1000)
      expect(t.snapshot).toEqual(before)
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it.each(['Linus', 'Grace'])('a further value change to %s restarts it', (value) => {
      t.type('Grace')
      vi.advanceTimersByTime(600)
      t.type(value)
      callsAfterFullDuration()
    })

    it('a recheck that finds the same values is not activity', () => {
      t.type('Grace')
      vi.advanceTimersByTime(600)
      t.machine.recheckDirty()
      vi.advanceTimersByTime(400)
      expect(notify).toHaveBeenCalledTimes(1)
    })

    it('a recheck that finds other values restarts it', () => {
      t.type('Grace')
      vi.advanceTimersByTime(600)
      t.world.values = [['name', 'Linus']]
      t.machine.recheckDirty()
      callsAfterFullDuration()
    })

    it('a recheck that finds the baseline stops it', () => {
      t.type('Grace')
      t.world.values = [['name', 'Ada']]
      t.machine.recheckDirty()
      expect(t.snapshot.isDirty).toBe(false)
      quiet()
    })

    it('stops when the form becomes clean', () => {
      t.type('Grace')
      t.type('Ada')
      quiet()
    })

    it('does not start without a handler', () => {
      t.inactivity.handler = undefined
      t.type('Grace')
      t.inactivity.handler = notify
      quiet()
    })

    it.each(['handler', 'duration'] as const)('stops when synced without a %s', (missing) => {
      t.type('Grace')
      if (missing === 'handler') t.inactivity.handler = undefined
      else t.config.dirtyInactivityMs = undefined
      t.machine.syncDirtyInactivity()
      t.inactivity.handler = notify
      t.config.dirtyInactivityMs = 1000
      t.machine.syncDirtyInactivity()
      quiet()
    })

    it('a sync while enabled leaves the running timer and its duration alone', () => {
      t.type('Grace')
      vi.advanceTimersByTime(600)
      t.config.dirtyInactivityMs = 5000
      t.machine.syncDirtyInactivity()
      vi.advanceTimersByTime(400)
      expect(notify).toHaveBeenCalledTimes(1)
    })

    it('stops when the baseline is recaptured', () => {
      t.type('Grace')
      t.machine.resetDirtyBaseline()
      t.flush()
      quiet()
    })

    it.each(['closing', 'closed'] as const)('stops on entering %s', (state) => {
      t.type('Grace')
      t.machine.setOpen(false)
      if (state === 'closed') t.machine.exitComplete()
      quiet()
    })

    it('stops on reopening from closing', () => {
      t.type('Grace')
      t.machine.setOpen(false)
      t.openNow()
      quiet()
    })

    it('stops on unmount', () => {
      t.type('Grace')
      t.machine.unmount()
      quiet()
    })

    it('stops while submitting, even if a value changes', () => {
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      t.type('Grace')
      t.machine.submit()
      t.type('Linus')
      quiet()
    })

    it.each([
      ['error', { status: 'error', errors: {} }],
      ['blocked', { status: 'blocked', reason: 'No' }],
    ])('#10 starts it again after an %s result', async (_, result) => {
      const submission = deferred<unknown>()
      t.onSubmit.mockReturnValue(submission.promise)
      t.type('Grace')
      t.machine.submit()
      vi.advanceTimersByTime(600)
      submission.resolve(result)
      await flushPromises()
      callsAfterFullDuration()
    })

    it('does not start after a success that leaves the container open', () => {
      t.config.closeOnSuccess = false
      t.type('Grace')
      t.machine.submit()
      t.flush()
      quiet()
    })

    it('does not start for a settlement after the container closed', async () => {
      const submission = deferred<unknown>()
      t.onSubmit.mockReturnValue(submission.promise)
      t.type('Grace')
      t.machine.submit()
      t.machine.setOpen(false)
      submission.resolve({ status: 'error', errors: {} })
      await flushPromises()
      quiet()
    })

    it('stops while confirming a close, even if a value changes', () => {
      t.closeStart.handler = () => new Promise(() => {})
      t.type('Grace')
      t.machine.closeRequest('cancel')
      t.type('Linus')
      quiet()
    })

    it.each([
      ['#6', true],
      ['#7', false],
    ])('%s starts it again when onCloseStart answers %s', async (_, value) => {
      const answer = deferred<boolean>()
      t.closeStart.handler = () => answer.promise
      t.type('Grace')
      t.machine.closeRequest('cancel')
      vi.advanceTimersByTime(600)
      answer.resolve(value)
      await flushPromises()
      callsAfterFullDuration()
    })

    it('does not start when the consumer closes during #6', () => {
      t.closeStart.handler = () => true
      t.effects.emitOpenChange.mockImplementation(() => void t.machine.setOpen(false))
      t.type('Grace')
      t.machine.closeRequest('cancel')
      quiet()
    })

    it('does not start after #7 when the form became clean while confirming', async () => {
      const answer = deferred<boolean>()
      t.closeStart.handler = () => answer.promise
      t.type('Grace')
      t.machine.closeRequest('cancel')
      t.type('Ada')
      answer.resolve(false)
      await flushPromises()
      quiet()
    })

    it('a stale answer does not restart it', async () => {
      const stale = deferred<boolean>()
      t.closeStart.handler = () => stale.promise
      t.machine.closeRequest('cancel')
      t.machine.setOpen(false)
      t.openNow()
      t.type('Grace')
      vi.advanceTimersByTime(600)
      stale.resolve(false)
      await flushPromises()
      vi.advanceTimersByTime(400)
      expect(notify).toHaveBeenCalledTimes(1)
    })

    it('keeps a throwing handler from escaping', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      notify.mockImplementation(() => {
        throw new Error('x')
      })
      t.type('Grace')
      expect(() => vi.advanceTimersByTime(1000)).not.toThrow()
      expect(error).toHaveBeenCalledOnce()
    })
  })

  describe('restart (#14)', () => {
    beforeEach(() => {
      t.openNow()
      t.effects.moveFocus.mockClear()
    })

    const enter = (state: 'idle' | 'submitting' | 'confirmingClose'): void => {
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      t.closeStart.handler = () => new Promise(() => {})
      if (state === 'submitting') t.machine.submit()
      if (state === 'confirmingClose') t.machine.closeRequest('cancel')
    }

    it('tells an opening from a restart when focus is to be moved', () => {
      t.machine.setOpen(false)
      t.openNow()
      expect(t.effects.moveFocus).toHaveBeenLastCalledWith('opening')
      t.machine.restart()
      t.flush()
      expect(t.effects.moveFocus).toHaveBeenLastCalledWith('restart')
    })

    it.each(['idle', 'submitting', 'confirmingClose'] as const)('starts over from %s', (state) => {
      t.type('Grace')
      enter(state)
      const opening = t.snapshot.openingId
      t.machine.restart()
      expect(t.effects.restarting).toHaveBeenCalledOnce()
      expect(t.snapshot).toMatchObject({
        state: 'idle', isDirty: false, isSubmitting: false, submitResult: null, openingId: opening + 1,
      })
      t.world.values = [['name', 'Next']]
      t.flush()
      t.machine.updateDirty()
      expect(t.snapshot.isDirty, 'captured again once the content is ready').toBe(false)
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
      expect(t.effects.emitCloseComplete).not.toHaveBeenCalled()
    })

    it('tells the host while the state is still the old one', () => {
      enter('submitting')
      let seen: string | undefined
      t.effects.restarting.mockImplementation(() => {
        seen = t.snapshot.state
      })
      t.machine.restart()
      expect(seen).toBe('submitting')
    })

    it.each(['closing', 'closed'] as const)('has no effect in %s', (state) => {
      t.machine.setOpen(false)
      if (state === 'closed') t.machine.exitComplete()
      const opening = t.snapshot.openingId
      t.machine.restart()
      expect(t.effects.restarting).not.toHaveBeenCalled()
      expect(t.snapshot).toMatchObject({ state, openingId: opening })
    })

    it('has no effect after unmount', () => {
      t.machine.unmount()
      t.machine.restart()
      expect(t.effects.restarting).not.toHaveBeenCalled()
    })

    it('ignores the settlement of the discarded submission', async () => {
      const submission = deferred<unknown>()
      t.onSubmit.mockReturnValue(submission.promise)
      t.machine.submit()
      t.machine.restart()
      t.flush()
      submission.resolve({ status: 'success' })
      await flushPromises()
      t.flush()
      expect(t.snapshot).toMatchObject({ state: 'idle', isSubmitting: false, submitResult: null })
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it('ignores a submission restarted from inside onSubmit', () => {
      t.onSubmit.mockImplementation(() => {
        t.machine.restart()
        return { status: 'blocked', reason: 'old' }
      })
      t.machine.submit()
      expect(t.snapshot).toMatchObject({ state: 'idle', isSubmitting: false, submitResult: null })
    })

    it('ignores a pending onCloseStart answer', async () => {
      const answer = deferred<boolean>()
      t.closeStart.handler = () => answer.promise
      t.machine.closeRequest('cancel')
      t.machine.restart()
      answer.resolve(true)
      await flushPromises()
      expect(t.snapshot.state).toBe('idle')
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it('sends onDirtyChange(false) at once if true was last sent', () => {
      t.type('Grace')
      vi.advanceTimersByTime(100)
      t.machine.restart()
      t.flush()
      expect(t.effects.emitDirtyChange.mock.calls).toEqual([[true], [false]])
    })

    it('cancels a pending notification, even before the content is ready', () => {
      t.type('Grace')
      t.machine.restart()
      vi.advanceTimersByTime(500)
      t.flush()
      expect(t.effects.emitDirtyChange).not.toHaveBeenCalled()
    })

    it('stops the inactivity timer', () => {
      const handler = vi.fn()
      t.inactivity.handler = handler
      t.type('Grace')
      t.machine.restart()
      vi.advanceTimersByTime(5000)
      expect(handler).not.toHaveBeenCalled()
    })

    it('skips the deferred capture and call of an earlier success', () => {
      t.onSubmit.mockReturnValue({ status: 'success' })
      t.machine.submit()
      t.machine.restart()
      t.flush()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it('still moves focus for the opening when restarted before the content was ready', () => {
      t.machine.setOpen(false)
      t.machine.setOpen(true)
      t.machine.restart()
      t.flush()
      expect(t.effects.moveFocus.mock.calls).toEqual([['opening']])
    })
  })

  describe('closing (#11–#13)', () => {
    beforeEach(() => t.openNow())

    it.each(['idle', 'submitting', 'confirmingClose'] as const)('#11 closes from %s without guards', (state) => {
      t.config.preventCloseWhenDirty = true
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      const handler = vi.fn(() => new Promise(() => {}))
      if (state === 'confirmingClose') {
        t.closeStart.handler = handler
        t.machine.closeRequest('cancel')
        handler.mockClear()
      }
      t.type('Grace')
      if (state === 'submitting') t.machine.submit()
      expect(t.snapshot.state).toBe(state)
      t.machine.setOpen(false)
      expect(t.snapshot.state).toBe('closing')
      expect(handler).not.toHaveBeenCalled()
      expect(t.effects.emitOpenChange).not.toHaveBeenCalled()
    })

    it('#12 calls onCloseComplete once and enters closed', () => {
      t.machine.setOpen(false)
      t.machine.exitComplete()
      t.machine.exitComplete()
      expect(t.snapshot.state).toBe('closed')
      expect(t.effects.emitCloseComplete).toHaveBeenCalledOnce()
    })

    it('ignores an exit signal while open', () => {
      t.machine.exitComplete()
      expect(t.snapshot.state).toBe('idle')
      expect(t.effects.emitCloseComplete).not.toHaveBeenCalled()
    })

    it('#13 reopens from closing without onCloseComplete', () => {
      t.machine.setOpen(false)
      t.openNow()
      t.machine.exitComplete()
      expect(t.snapshot.state).toBe('idle')
      expect(t.effects.emitCloseComplete).not.toHaveBeenCalled()
    })

    it('ignores repeated open and close values', () => {
      const opening = t.snapshot.openingId
      t.machine.setOpen(true)
      expect(t.snapshot.openingId).toBe(opening)
      t.machine.setOpen(false)
      t.machine.setOpen(false)
      expect(t.snapshot.state).toBe('closing')
    })
  })

  describe('custom form values (spec §6, §8)', () => {
    beforeEach(() => t.openNow())

    it('reads a baseline on capture and current values on a change', () => {
      expect(t.effects.captureValues.mock.calls).toEqual([['baseline']])
      t.type('Grace')
      expect(t.effects.captureValues).toHaveBeenLastCalledWith('current')
    })

    it('compares the baseline and the current values through compareValues', () => {
      t.effects.compareValues.mockImplementation(() => true)
      t.type('Grace')
      expect(t.snapshot.isDirty).toBe(false)
      const [baseline, current] = t.effects.compareValues.mock.calls.at(-1)!
      expect(baseline).toEqual([['name', 'Ada']])
      expect(current).toEqual([['name', 'Grace']])
    })

    it('treats a throwing comparison as not equal and reports it', () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
      t.effects.compareValues.mockImplementation(() => {
        throw new Error('cannot compare')
      })
      t.machine.updateDirty()
      expect(t.snapshot.isDirty).toBe(true)
      expect(errors).toHaveBeenCalled()
    })

    it('keeps isDirty when reading the values throws', () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
      t.type('Grace')
      t.effects.captureValues.mockImplementationOnce(() => {
        throw new Error('unavailable')
      })
      t.machine.updateDirty()
      expect(t.snapshot.isDirty).toBe(true)
      expect(errors).toHaveBeenCalledOnce()
    })

    it('keeps the baseline when a capture throws', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      t.type('Grace')
      t.effects.captureValues.mockImplementationOnce(() => {
        throw new Error('unavailable')
      })
      t.machine.resetDirtyBaseline()
      t.flush()
      expect(t.snapshot.isDirty).toBe(true)
      t.type('Ada')
      expect(t.snapshot.isDirty).toBe(false)
    })

    it('builds the submit data from a submit read', () => {
      t.onSubmit.mockReturnValue(new Promise(() => {}))
      t.effects.toSubmitData.mockImplementation(() => ({ supplied: 'yes' }))
      t.machine.submit()
      expect(t.effects.captureValues).toHaveBeenLastCalledWith('submit')
      expect(t.onSubmit.mock.calls[0]![0]).toEqual({ supplied: 'yes' })
    })

    it('settles as a thrown error when reading the submit data throws', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      t.effects.captureValues.mockImplementationOnce(() => {
        throw new Error('unavailable')
      })
      expect(t.machine.submit()).toBe(true)
      await flushPromises()
      expect(t.onSubmit).not.toHaveBeenCalled()
      expect(t.snapshot).toMatchObject({
        state: 'idle',
        isSubmitting: false,
        submitResult: { status: 'error', errors: { global: ['Generic failure'] } },
      })
    })

    it('recaptures with a baseline read after success and on resetDirtyBaseline', async () => {
      t.config.closeOnSuccess = false
      t.type('Grace')
      t.machine.submit()
      await flushPromises()
      t.effects.captureValues.mockClear()
      t.flush()
      expect(t.effects.captureValues.mock.calls).toEqual([['baseline']])
      t.machine.resetDirtyBaseline()
      t.flush()
      expect(t.effects.captureValues.mock.calls).toEqual([['baseline'], ['baseline']])
    })

    it('notifyValueChange is an observable value change', () => {
      t.inactivity.handler = vi.fn()
      t.world.values = [['name', 'Grace']]
      t.machine.notifyValueChange()
      expect(t.snapshot.isDirty).toBe(true)
      vi.advanceTimersByTime(1000)
      expect(t.inactivity.handler).toHaveBeenCalledOnce()
    })

    it('notifyValueChange has no effect once closed', () => {
      t.machine.setOpen(false)
      t.effects.captureValues.mockClear()
      t.machine.notifyValueChange()
      expect(t.effects.captureValues).not.toHaveBeenCalled()
    })
  })
})
