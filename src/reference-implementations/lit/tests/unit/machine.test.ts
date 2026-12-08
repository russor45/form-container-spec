import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ContainerMachine } from '../../src/machine.js'
import { deferred, FakeHost, opened, settle } from './fake-host.js'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const dirty = (host: FakeHost, machine: ContainerMachine, value = 'edited') => {
  host.values = value
  machine.valuesChanged()
}

describe('initial state and #1', () => {
  it('starts closed and fires nothing', () => {
    const host = new FakeHost()
    const machine = new ContainerMachine(host)
    expect(machine.state).toBe('closed')
    expect(host.log).toEqual([])
  })

  it('opens to idle with fresh state and captures the baseline after rendering', () => {
    const host = new FakeHost()
    const machine = new ContainerMachine(host)
    machine.setOpen(true)
    expect(machine.state).toBe('idle')
    expect([machine.isSubmitting, machine.isDirty, machine.submitResult]).toEqual([false, false, null])
    expect(host.log).toEqual(['opening'])
    host.render()
    expect(host.log).toEqual(['opening', 'capture'])
  })

  it('ignores open=true while already open', () => {
    const { host, machine } = opened()
    machine.setOpen(true)
    expect(host.log).toEqual([])
  })
})

describe('#2 submit', () => {
  it('collects data, calls onSubmit and enters submitting', () => {
    const pending = deferred()
    const { host, machine } = opened((h) => (h.submitImpl = () => pending.promise))
    machine.submit()
    expect(machine.state).toBe('submitting')
    expect(machine.isSubmitting).toBe(true)
    expect(machine.submitResult).toBeNull()
    expect(host.log).toEqual(['collect', 'submit'])
  })

  it('passes the submitter in the submit details, or null', () => {
    const { host, machine } = opened((h) => (h.closeOnSuccessValue = false))
    const submitter = {} as HTMLElement
    machine.submit(submitter)
    machine.submit()
    expect(host.details.map((details) => details.submitter)).toEqual([submitter, null])
    expect(host.details[0]!.submitter).toBe(submitter)
  })

  it('is ignored when closed, submitting, confirming or closing', () => {
    const host = new FakeHost()
    const closed = new ContainerMachine(host)
    closed.submit()
    expect(host.log).toEqual([])

    const a = opened((h) => (h.submitImpl = () => new Promise(() => {})))
    a.machine.submit()
    a.machine.submit()
    expect(a.host.count('submit')).toBe(1)

    const b = opened((h) => (h.closeStart = () => new Promise(() => {})))
    b.machine.requestClose('cancel')
    b.machine.submit()
    expect(b.host.count('submit')).toBe(0)

    const c = opened()
    c.machine.setOpen(false)
    c.machine.submit()
    expect(c.host.count('submit')).toBe(0)
  })
})

describe('#3–#5 close requests', () => {
  it('#3 rejects while dirty with preventCloseWhenDirty, without asking onCloseStart', () => {
    const { host, machine } = opened((h) => {
      h.preventClose = true
      h.closeStart = () => true
    })
    dirty(host, machine)
    machine.requestClose('escape')
    expect(machine.state).toBe('idle')
    expect(host.log.filter((e) => !e.startsWith('dirty'))).toEqual([])
  })

  it('#4 asks the consumer to close and stays idle', () => {
    const { host, machine } = opened()
    machine.requestClose('close-button')
    expect(host.log).toEqual(['openChange:close-button'])
    expect(machine.state).toBe('idle')
  })

  it('#5 asks onCloseStart and enters confirmingClose', () => {
    const { host, machine } = opened((h) => (h.closeStart = () => new Promise(() => {})))
    machine.requestClose('outside')
    expect(host.log).toEqual(['closeStart:outside'])
    expect(machine.state).toBe('confirmingClose')
  })

  it('has no effect while closed or closing', () => {
    const { host, machine } = opened()
    machine.setOpen(false)
    machine.requestClose('cancel')
    machine.exitFinished()
    machine.requestClose('cancel')
    expect(host.log.filter((e) => e.startsWith('openChange'))).toEqual([])
  })

  it('is rejected while submitting', () => {
    const { host, machine } = opened((h) => (h.submitImpl = () => new Promise(() => {})))
    machine.submit()
    machine.requestClose('cancel')
    expect(host.log.filter((e) => e.startsWith('openChange'))).toEqual([])
  })

  it('is rejected while confirming', () => {
    const { host, machine } = opened((h) => (h.closeStart = () => new Promise(() => {})))
    machine.requestClose('cancel')
    machine.requestClose('escape')
    expect(host.log).toEqual(['closeStart:cancel'])
  })
})

describe('#6 and #7 onCloseStart answers', () => {
  for (const answer of [true, undefined, null, 0, '']) {
    it(`#6 ${JSON.stringify(answer)} allows the close`, async () => {
      const { host, machine } = opened((h) => (h.closeStart = () => Promise.resolve(answer)))
      machine.requestClose('cancel')
      await settle()
      expect(host.log).toEqual(['closeStart:cancel', 'openChange:cancel'])
      expect(machine.state).toBe('idle')
    })
  }

  it('#6 applies a synchronous answer immediately', () => {
    const { host, machine } = opened((h) => (h.closeStart = () => true))
    machine.requestClose('cancel')
    expect(host.log).toEqual(['closeStart:cancel', 'openChange:cancel'])
  })

  const vetoes: Array<[string, () => unknown]> = [
    ['false', () => false],
    ['resolved false', () => Promise.resolve(false)],
    ['rejection', () => Promise.reject(new Error('no'))],
    [
      'throw',
      () => {
        throw new Error('no')
      },
    ],
  ]
  for (const [name, impl] of vetoes) {
    it(`#7 ${name} keeps the container open`, async () => {
      const { host, machine } = opened((h) => (h.closeStart = impl))
      machine.requestClose('cancel')
      await settle()
      expect(machine.state).toBe('idle')
      expect(host.log).toEqual(['closeStart:cancel'])
    })
  }

  it('ignores an answer after the consumer closed', async () => {
    const answer = deferred<boolean>()
    const { host, machine } = opened((h) => (h.closeStart = () => answer.promise))
    machine.requestClose('cancel')
    machine.setOpen(false)
    answer.resolve(true)
    await settle()
    expect(host.log.filter((e) => e.startsWith('openChange'))).toEqual([])
  })

  it('ignores the answer to an earlier confirmation (A-16)', async () => {
    const first = deferred<boolean>()
    const answers = [first.promise, new Promise<boolean>(() => {})]
    const { host, machine } = opened((h) => (h.closeStart = () => answers.shift()))
    machine.requestClose('cancel')
    machine.setOpen(false)
    machine.setOpen(true)
    machine.requestClose('cancel')
    first.resolve(true)
    await settle()
    expect(machine.state).toBe('confirmingClose')
    expect(host.count('openChange:cancel')).toBe(0)
  })
})

describe('#8–#10 settlement', () => {
  it('#8 success: result, recapture after render, then onOpenChange', () => {
    const { host, machine } = opened((h) => (h.submitImpl = () => ({ status: 'success', data: 1 })))
    dirty(host, machine)
    machine.submit()
    expect(machine.state).toBe('idle')
    expect(machine.isSubmitting).toBe(false)
    expect(machine.submitResult).toEqual({ status: 'success', data: 1 })
    expect(host.count('openChange:success')).toBe(0)
    host.render()
    expect(machine.isDirty).toBe(false)
    expect(host.log.filter((e) => !e.startsWith('dirty'))).toEqual([
      'collect',
      'submit',
      'capture',
      'openChange:success',
    ])
  })

  it('#8 ignores the close guards', () => {
    const { host, machine } = opened((h) => {
      h.preventClose = true
      h.closeStart = () => false
    })
    dirty(host, machine)
    machine.submit()
    host.render()
    expect(host.count('openChange:success')).toBe(1)
    expect(host.log.some((e) => e.startsWith('closeStart'))).toBe(false)
  })

  it('#9 success with closeOnSuccess=false recaptures only', () => {
    const { host, machine } = opened((h) => (h.closeOnSuccessValue = false))
    dirty(host, machine)
    machine.submit()
    host.render()
    expect(machine.isDirty).toBe(false)
    expect(host.count('openChange:success')).toBe(0)
  })

  it('skips the deferred capture once idle has been left', () => {
    const { host, machine } = opened()
    machine.submit()
    machine.setOpen(false)
    host.render()
    expect(host.count('capture')).toBe(0)
    expect(host.count('openChange:success')).toBe(0)
  })

  it('skips the deferred capture once another submission started', () => {
    let calls = 0
    const { host, machine } = opened(
      (h) => (h.submitImpl = () => (++calls === 1 ? undefined : new Promise(() => {}))),
    )
    machine.submit()
    machine.submit()
    host.render()
    expect(host.count('capture')).toBe(0)
    expect(host.count('openChange:success')).toBe(0)
  })

  for (const result of [
    { status: 'error', errors: { global: ['x'] } },
    { status: 'blocked', reason: 'y' },
  ]) {
    it(`#10 ${result.status} stays open and dirty`, async () => {
      const { host, machine } = opened((h) => (h.submitImpl = () => Promise.resolve(result)))
      dirty(host, machine)
      machine.submit()
      await settle()
      host.render()
      expect(machine.state).toBe('idle')
      expect(machine.isDirty).toBe(true)
      expect(machine.submitResult).toBe(result)
      expect(host.count('capture')).toBe(0)
    })
  }

  it('treats a rejection as an error with a generic message', async () => {
    const { machine } = opened((h) => (h.submitImpl = () => Promise.reject(new Error('secret'))))
    machine.submit()
    await settle()
    expect(machine.submitResult?.status).toBe('error')
    expect(JSON.stringify(machine.submitResult)).not.toContain('secret')
  })
})

describe('#11–#13 closing', () => {
  it('#11 closes from idle, submitting and confirmingClose without guards', () => {
    for (const prepare of [
      (_: ContainerMachine) => {},
      (m: ContainerMachine) => m.submit(),
      (m: ContainerMachine) => m.requestClose('cancel'),
    ]) {
      const { host, machine } = opened((h) => {
        h.submitImpl = () => new Promise(() => {})
        h.closeStart = () => new Promise(() => {})
      })
      prepare(machine)
      host.log.length = 0
      machine.setOpen(false)
      expect(machine.state).toBe('closing')
      expect(host.log).toEqual(['beginExit'])
    }
  })

  it('#12 completes the exit once', () => {
    const { host, machine } = opened()
    machine.setOpen(false)
    machine.exitFinished()
    machine.exitFinished()
    expect(machine.state).toBe('closed')
    expect(host.count('closed')).toBe(1)
  })

  it('#13 reopens during closing and aborts the exit', () => {
    const { host, machine } = opened()
    machine.setOpen(false)
    machine.setOpen(true)
    machine.exitFinished()
    host.render()
    expect(machine.state).toBe('idle')
    expect(host.count('closed')).toBe(0)
    expect(host.count('capture')).toBe(1)
  })
})

describe('#14 restart', () => {
  const never = () => new Promise<never>(() => {})
  const reach = (state: 'idle' | 'submitting' | 'confirmingClose') => {
    const t = opened((h) => {
      h.submitImpl = never
      h.closeStart = never
    })
    if (state === 'submitting') t.machine.submit()
    if (state === 'confirmingClose') t.machine.requestClose('cancel')
    t.host.log.length = 0
    return t
  }

  it.each(['idle', 'submitting', 'confirmingClose'] as const)('starts over from %s without opening', (state) => {
    const { host, machine } = reach(state)
    machine.restart()
    expect(machine.state).toBe('idle')
    expect([machine.isSubmitting, machine.isDirty, machine.submitResult]).toEqual([false, false, null])
    host.render()
    expect(host.log).toEqual(['restarting', 'capture'])
  })

  it('has no effect in closing, closed or after destroy', () => {
    const { host, machine } = opened()
    machine.setOpen(false)
    host.log.length = 0
    machine.restart()
    machine.exitFinished()
    machine.restart()
    expect(machine.state).toBe('closed')
    const destroyed = opened()
    destroyed.machine.destroy()
    destroyed.machine.restart()
    expect(host.count('restarting') + destroyed.host.count('restarting')).toBe(0)
  })

  it('ignores the settlement of the discarded submission', async () => {
    const submission = deferred()
    const { host, machine } = opened((h) => (h.submitImpl = () => submission.promise))
    machine.submit()
    machine.restart()
    host.render()
    submission.resolve(undefined)
    await settle()
    host.render()
    expect([machine.state, machine.isSubmitting, machine.submitResult]).toEqual(['idle', false, null])
    expect(host.count('openChange:success')).toBe(0)
  })

  it('ignores a pending onCloseStart answer', async () => {
    const answer = deferred()
    const { host, machine } = opened((h) => (h.closeStart = () => answer.promise))
    machine.requestClose('cancel')
    machine.restart()
    answer.resolve(true)
    await settle()
    expect(machine.state).toBe('idle')
    expect(host.count('openChange:cancel')).toBe(0)
  })

  it('skips the deferred capture and call of an earlier success', () => {
    const { host, machine } = opened()
    machine.submit()
    machine.restart()
    host.render()
    expect(host.count('openChange:success')).toBe(0)
  })

  it('sends false at once if true was last sent, and drops a pending notification', () => {
    const { host, machine } = opened()
    dirty(host, machine)
    machine.restart()
    vi.advanceTimersByTime(1000)
    host.render()
    expect(host.count('dirty:true') + host.count('dirty:false')).toBe(0)
    dirty(host, machine, 'again')
    vi.advanceTimersByTime(300)
    machine.restart()
    host.render()
    expect(host.log.filter((entry) => entry.startsWith('dirty:'))).toEqual(['dirty:true', 'dirty:false'])
  })

  it('stops the inactivity timer', () => {
    const { host, machine } = opened((h) => (h.inactivityMs = 1000))
    dirty(host, machine)
    machine.restart()
    vi.advanceTimersByTime(5000)
    expect(host.count('inactivity')).toBe(0)
  })
})

describe('submission tracking', () => {
  it('a late settlement only ends isSubmitting', async () => {
    const pending = deferred()
    const { host, machine } = opened((h) => (h.submitImpl = () => pending.promise))
    machine.submit()
    machine.setOpen(false)
    expect(machine.isSubmitting).toBe(true)
    machine.exitFinished()
    pending.resolve({ status: 'success' })
    await settle()
    host.render()
    expect(machine.isSubmitting).toBe(false)
    expect(machine.submitResult).toBeNull()
    expect(host.count('capture')).toBe(0)
    expect(host.count('openChange:success')).toBe(0)
  })

  it('a submission discarded by reopening is ignored', async () => {
    const pending = deferred()
    const { host, machine } = opened((h) => (h.submitImpl = () => pending.promise))
    machine.submit()
    machine.setOpen(false)
    machine.setOpen(true)
    expect(machine.isSubmitting).toBe(false)
    host.render()
    host.log.length = 0
    pending.resolve({ status: 'error', errors: {} })
    await settle()
    host.render()
    expect(machine.submitResult).toBeNull()
    expect(host.log).toEqual([])
  })

  it('a settlement after destroy does nothing and does not throw', async () => {
    const pending = deferred()
    const { host, machine } = opened((h) => (h.submitImpl = () => pending.promise))
    machine.submit()
    machine.destroy()
    host.log.length = 0
    pending.reject(new Error('late'))
    await settle()
    expect(host.log).toEqual([])
  })

  it('a close made synchronously inside onSubmit makes the settlement late', () => {
    let machine!: ContainerMachine
    const a = opened(
      (h) =>
        (h.submitImpl = () => {
          machine.setOpen(false)
        }),
    )
    machine = a.machine
    machine.submit()
    a.host.render()
    expect(machine.state).toBe('closing')
    expect(machine.isSubmitting).toBe(false)
    expect(a.host.count('openChange:success')).toBe(0)
  })
})

describe('dirty tracking', () => {
  it('updates isDirty synchronously and compares with the baseline', () => {
    const { host, machine } = opened()
    dirty(host, machine)
    expect(machine.isDirty).toBe(true)
    dirty(host, machine, 'initial')
    expect(machine.isDirty).toBe(false)
  })

  it('does not report dirty before the baseline is captured', () => {
    const host = new FakeHost()
    const machine = new ContainerMachine(host)
    machine.setOpen(true)
    dirty(host, machine)
    expect(machine.isDirty).toBe(false)
  })

  it('freezes isDirty outside the open states', () => {
    const { host, machine } = opened()
    machine.setOpen(false)
    dirty(host, machine)
    expect(machine.isDirty).toBe(false)
  })

  it('notifies after debounceMs of stability, never repeating a value', () => {
    const { host, machine } = opened()
    dirty(host, machine)
    vi.advanceTimersByTime(299)
    expect(host.log).toEqual([])
    vi.advanceTimersByTime(1)
    expect(host.log).toEqual(['dirty:true'])
    dirty(host, machine, 'initial')
    dirty(host, machine, 'again')
    vi.advanceTimersByTime(1000)
    expect(host.log).toEqual(['dirty:true'])
  })

  it('restarts the wait only when isDirty changes', () => {
    const { host, machine } = opened()
    dirty(host, machine, 'a')
    vi.advanceTimersByTime(200)
    dirty(host, machine, 'ab')
    vi.advanceTimersByTime(100)
    expect(host.log).toEqual(['dirty:true'])
  })

  it('recapture cancels a pending call and reports false at once', () => {
    const { host, machine } = opened()
    dirty(host, machine)
    vi.advanceTimersByTime(300)
    host.log.length = 0
    machine.resetDirtyBaseline()
    host.render()
    expect(host.log).toEqual(['capture', 'dirty:false'])
  })

  it('closing cancels a pending call', () => {
    const { host, machine } = opened()
    dirty(host, machine)
    machine.setOpen(false)
    vi.advanceTimersByTime(1000)
    expect(host.log.some((e) => e.startsWith('dirty'))).toBe(false)
  })

  it('on reopening, reports false at once with the capture (A-14)', () => {
    const { host, machine } = opened()
    dirty(host, machine)
    vi.advanceTimersByTime(300)
    machine.setOpen(false)
    machine.exitFinished()
    host.log.length = 0
    machine.setOpen(true)
    host.render()
    expect(host.log).toContain('dirty:false')
  })
})

describe('dirty inactivity', () => {
  const open = (configure?: (host: FakeHost) => void) =>
    opened((h) => {
      h.inactivityMs = 1000
      h.debounce = 1_000_000_000
      configure?.(h)
    })
  const calls = (host: FakeHost) => host.count('inactivity')
  const quiet = (host: FakeHost, ms = 5000) => {
    vi.advanceTimersByTime(ms)
    expect(calls(host)).toBe(0)
  }
  /** The call comes after exactly the full duration from now. */
  const callsAfterFullDuration = (host: FakeHost) => {
    quiet(host, 999)
    vi.advanceTimersByTime(1)
    expect(calls(host)).toBe(1)
  }

  it('calls once after the full duration, changing nothing', () => {
    const { host, machine } = open()
    dirty(host, machine)
    callsAfterFullDuration(host)
    vi.advanceTimersByTime(5000)
    expect(host.log).toEqual(['inactivity'])
    expect([machine.state, machine.isDirty]).toEqual(['idle', true])
  })

  it.each(['linus', 'edited'])('a further value change to %s restarts it', (value) => {
    const { host, machine } = open()
    dirty(host, machine)
    vi.advanceTimersByTime(600)
    dirty(host, machine, value)
    callsAfterFullDuration(host)
  })

  it('stops when the form becomes clean', () => {
    const { host, machine } = open()
    dirty(host, machine)
    dirty(host, machine, 'initial')
    quiet(host)
  })

  it.each([undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])('is disabled for a duration of %s', (ms) => {
    const { host, machine } = open((h) => (h.inactivityMs = ms))
    dirty(host, machine)
    quiet(host)
  })

  it('is disabled without a listener', () => {
    const { host, machine } = open((h) => (h.inactivityListener = false))
    dirty(host, machine)
    host.inactivityListener = true
    quiet(host)
  })

  it.each(['listener', 'duration'] as const)('stops when synced without a %s', (missing) => {
    const { host, machine } = open()
    dirty(host, machine)
    if (missing === 'listener') host.inactivityListener = false
    else host.inactivityMs = undefined
    machine.syncDirtyInactivity()
    host.inactivityListener = true
    host.inactivityMs = 1000
    machine.syncDirtyInactivity()
    quiet(host)
  })

  it('applies a changed duration from the next start', () => {
    const { host, machine } = open()
    dirty(host, machine)
    host.inactivityMs = 5000
    machine.syncDirtyInactivity()
    vi.advanceTimersByTime(1000)
    expect(calls(host)).toBe(1)
    dirty(host, machine, 'more')
    vi.advanceTimersByTime(4999)
    expect(calls(host)).toBe(1)
    vi.advanceTimersByTime(1)
    expect(calls(host)).toBe(2)
  })

  // `setTimeout` runs a longer delay than 2^31 - 1 milliseconds at once.
  it('waits for the whole of a duration longer than one browser timeout can hold', () => {
    const { host, machine } = open((h) => (h.inactivityMs = 2 ** 31 + 100))
    dirty(host, machine)
    vi.advanceTimersByTime(2 ** 31 - 1)
    vi.advanceTimersByTime(100)
    expect(calls(host)).toBe(0)
    vi.advanceTimersByTime(1)
    expect(calls(host)).toBe(1)
  })

  it('stops when the baseline is recaptured', () => {
    const { host, machine } = open()
    dirty(host, machine)
    machine.resetDirtyBaseline()
    host.render()
    quiet(host)
  })

  it.each(['closing', 'closed'] as const)('stops on entering %s', (state) => {
    const { host, machine } = open()
    dirty(host, machine)
    machine.setOpen(false)
    if (state === 'closed') machine.exitFinished()
    quiet(host)
  })

  it('stops on reopening and on destroy', () => {
    const reopened = open()
    dirty(reopened.host, reopened.machine)
    reopened.machine.setOpen(false)
    reopened.machine.setOpen(true)
    reopened.host.render()
    quiet(reopened.host)

    const destroyed = open()
    dirty(destroyed.host, destroyed.machine)
    destroyed.machine.destroy()
    quiet(destroyed.host)
  })

  it('stops while submitting, even if a value changes', () => {
    const { host, machine } = open((h) => (h.submitImpl = () => new Promise(() => {})))
    dirty(host, machine)
    machine.submit()
    dirty(host, machine, 'more')
    quiet(host)
  })

  it.each([
    ['error', { status: 'error', errors: {} }],
    ['blocked', { status: 'blocked', reason: 'No' }],
  ])('#10 starts it again after an %s result', async (_, result) => {
    const pending = deferred()
    const { host, machine } = open((h) => (h.submitImpl = () => pending.promise))
    dirty(host, machine)
    machine.submit()
    vi.advanceTimersByTime(600)
    pending.resolve(result)
    await settle()
    callsAfterFullDuration(host)
  })

  it('does not start after a success that leaves the container open', () => {
    const { host, machine } = open((h) => (h.closeOnSuccessValue = false))
    dirty(host, machine)
    machine.submit()
    host.render()
    quiet(host)
  })

  it('stops while confirming a close, even if a value changes', () => {
    const { host, machine } = open((h) => (h.closeStart = () => new Promise(() => {})))
    dirty(host, machine)
    machine.requestClose('cancel')
    dirty(host, machine, 'more')
    quiet(host)
  })

  it.each([
    ['#6', true],
    ['#7', false],
  ])('%s starts it again when onCloseStart answers %s', async (_, value) => {
    const answer = deferred()
    const { host, machine } = open((h) => (h.closeStart = () => answer.promise))
    dirty(host, machine)
    machine.requestClose('cancel')
    vi.advanceTimersByTime(600)
    answer.resolve(value)
    await settle()
    callsAfterFullDuration(host)
  })

  it('does not start when the consumer closes during #6', () => {
    const { host, machine } = open((h) => (h.closeStart = () => true))
    host.requestOpenChange = () => machine.setOpen(false)
    dirty(host, machine)
    machine.requestClose('cancel')
    quiet(host)
  })

  it('a stale answer does not restart it', async () => {
    const stale = deferred()
    const { host, machine } = open((h) => (h.closeStart = () => stale.promise))
    machine.requestClose('cancel')
    machine.setOpen(false)
    machine.setOpen(true)
    host.render()
    dirty(host, machine)
    vi.advanceTimersByTime(600)
    stale.resolve(false)
    await settle()
    vi.advanceTimersByTime(400)
    expect(calls(host)).toBe(1)
  })
})

describe('resetDirtyBaseline', () => {
  it('takes effect in idle and confirmingClose, when the capture happens', () => {
    for (const confirming of [false, true]) {
      const { host, machine } = opened((h) => (h.closeStart = () => new Promise(() => {})))
      dirty(host, machine)
      if (confirming) machine.requestClose('cancel')
      machine.resetDirtyBaseline()
      expect(machine.isDirty).toBe(true)
      host.render()
      expect(machine.isDirty).toBe(false)
    }
  })

  it('is ignored while submitting, closing and closed', () => {
    const { host, machine } = opened((h) => (h.submitImpl = () => new Promise(() => {})))
    dirty(host, machine)
    machine.submit()
    machine.resetDirtyBaseline()
    host.render()
    expect(machine.isDirty).toBe(true)
    machine.setOpen(false)
    machine.resetDirtyBaseline()
    machine.exitFinished()
    machine.resetDirtyBaseline()
    host.render()
    expect(host.count('capture')).toBe(0)
  })

  it('is skipped if the container reopened before the capture', () => {
    const { host, machine } = opened()
    machine.resetDirtyBaseline()
    machine.setOpen(false)
    machine.setOpen(true)
    host.render()
    expect(host.count('capture')).toBe(1)
  })
})

describe('custom form values (spec §6)', () => {
  it('a throw while collecting data settles as a thrown error, without calling onSubmit', async () => {
    const { host, machine } = opened()
    host.collectThrows = true
    machine.submit()
    await settle()
    expect(host.count('submit')).toBe(0)
    expect(machine.state).toBe('idle')
    expect(machine.isSubmitting).toBe(false)
    expect(machine.submitResult).toMatchObject({ status: 'error' })
  })
})
