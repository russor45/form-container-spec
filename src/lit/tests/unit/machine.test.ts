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

  it('after reopening, reports false once the new state has held (A-14)', () => {
    const { host, machine } = opened()
    dirty(host, machine)
    vi.advanceTimersByTime(300)
    machine.setOpen(false)
    machine.exitFinished()
    host.log.length = 0
    machine.setOpen(true)
    host.render()
    expect(host.log).not.toContain('dirty:false')
    vi.advanceTimersByTime(300)
    expect(host.log).toContain('dirty:false')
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
