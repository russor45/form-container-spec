/** Dirty tracking and onDirtyChange (§7, §8, §9). Real timers throughout. */
import type { SpecProps, SubmitResult } from '../adapter.js'
import type { Context, Harness } from '../context.js'
import { deferred, settle, sleep } from '../dom.js'
import { content, field, fixtureButton } from '../fixtures.js'
import { el } from '../nodes.js'

const DEBOUNCE = 50

export function dirty(ctx: Context): void {
  const { req, expect, vi, userEvent, wait } = ctx

  const open = (props: Partial<SpecProps> = {}) =>
    ctx.open({ props: { debounceMs: DEBOUNCE, closeOnSuccess: false, ...props } })

  const notified = (h: Harness, ...values: boolean[]) =>
    vi.waitFor(() => expect(h.dirtyLog.map((entry) => entry.value)).toEqual(values), wait)

  const fire = (element: Element, type: 'input' | 'change'): void =>
    void element.dispatchEvent(new Event(type, { bubbles: true }))

  req('FCS-8-dirty-baseline', 'MUST', async () => {
    const h = await open()
    expect(h.state().isDirty).toBe(false)
    fire(h.control('name'), 'input')
    expect(h.state().isDirty, 'initial values equal the baseline').toBe(false)
  })

  for (const type of ['input', 'change'] as const) {
    req('FCS-8-dirty-sync', 'MUST', type, async () => {
      const h = await open()
      h.control('name').value = 'Grace'
      fire(h.control('name'), type)
      expect(h.state().isDirty).toBe(true)
    })
  }

  req('FCS-9-debounce-not-isdirty', 'MUST', async () => {
    const h = await open({ debounceMs: 5000 })
    h.type('name', 'Grace')
    expect(h.state().isDirty).toBe(true)
  })

  req('FCS-8-dirty-by-value', 'MUST', 'reverting a text value', async () => {
    const h = await open()
    h.type('name', 'Grace')
    h.type('name', 'Ada')
    expect(h.state().isDirty).toBe(false)
  })

  req('FCS-8-dirty-by-value', 'MUST', 'order of entries with one name', async () => {
    const h = await ctx.open({
      slots: { content: content(field('First', 'tag', { value: 'a' }), field('Second', 'tag', { value: 'b' })) },
    })
    const [first, second] = h.form().querySelectorAll<HTMLInputElement>('[name="tag"]')
    first!.value = 'b'
    second!.value = 'a'
    fire(first!, 'input')
    expect(h.state().isDirty).toBe(true)
  })

  const fileField = content(el('input', { type: 'file', name: 'doc', 'aria-label': 'Document' }))

  /** A selection built in script, so the file's last-modified time is exact. */
  function select(h: Harness, name: string, lastModified: number): void {
    const transfer = new DataTransfer()
    transfer.items.add(new File(['content'], name, { type: 'text/plain', lastModified }))
    const input = h.control('doc')
    input.files = transfer.files
    fire(input, 'input')
    fire(input, 'change')
  }

  req('FCS-8-dirty-by-value', 'MUST', 'files by name, size, type and time', async () => {
    const h = await ctx.open({ slots: { content: fileField } })
    select(h, 'a.txt', 1000)
    expect(h.state().isDirty).toBe(true)
    h.actions.resetDirtyBaseline()
    await h.flush()
    await settle()
    expect(h.state().isDirty).toBe(false)
    select(h, 'a.txt', 1000)
    expect(h.state().isDirty, 'an equal file').toBe(false)
    select(h, 'a.txt', 2000)
    expect(h.state().isDirty, 'another last-modified time').toBe(true)
    select(h, 'b.txt', 1000)
    expect(h.state().isDirty, 'another name').toBe(true)
  })

  req('FCS-8-dirty-by-value', 'MUST', 'an emptied file input is clean', async () => {
    const h = await ctx.open({ slots: { content: fileField } })
    await userEvent.upload(h.control('doc'), new File(['x'], 'x.txt', { type: 'text/plain' }))
    expect(h.state().isDirty).toBe(true)
    h.control('doc').value = ''
    fire(h.control('doc'), 'change')
    expect(h.state().isDirty).toBe(false)
  })

  const resettable = content(field('Name', 'name', { value: 'Ada' }), fixtureButton('reset', undefined, { type: 'reset' }))

  req('FCS-8-dirty-reset', 'MUST', 'a reset button', async () => {
    const h = await ctx.open({ slots: { content: resettable } })
    h.type('name', 'Grace')
    await userEvent.click(h.fixture('reset'))
    await settle()
    expect(h.control('name').value).toBe('Ada')
    expect(h.state().isDirty).toBe(false)
  })

  req('FCS-8-dirty-reset', 'MUST', 'a cancelled reset', async () => {
    const h = await ctx.open({ slots: { content: resettable } })
    h.form().addEventListener('reset', (event) => event.preventDefault())
    h.type('name', 'Grace')
    await userEvent.click(h.fixture('reset'))
    await settle()
    expect(h.control('name').value).toBe('Grace')
    expect(h.state().isDirty).toBe(true)
  })

  // ── onDirtyChange ──────────────────────────────────────────────────
  req('FCS-8-dirty-debounce', 'MUST', 'one call once isDirty has held for debounceMs', async () => {
    const h = await open()
    const changed = performance.now()
    h.type('name', 'G')
    await sleep(10)
    h.type('name', 'Gr')
    await sleep(10)
    h.type('name', 'Gra')
    await notified(h, true)
    // One millisecond of allowance for timer rounding.
    expect(h.dirtyLog[0]!.at - changed).toBeGreaterThanOrEqual(DEBOUNCE - 1)
    await sleep(DEBOUNCE * 3)
    expect(h.dirtyChange).toHaveBeenCalledTimes(1)
  })

  req('FCS-8-dirty-debounce', 'MUST', 'a change of isDirty restarts the wait', async () => {
    const h = await open({ debounceMs: 100 })
    h.type('name', 'Grace')
    await sleep(60)
    h.type('name', 'Ada')
    const changed = performance.now()
    h.type('name', 'Linus')
    await notified(h, true)
    expect(h.dirtyLog[0]!.at - changed).toBeGreaterThanOrEqual(99)
  })

  req('FCS-8-dirty-debounce', 'MUST', 'no call when reverted in time', async () => {
    const h = await open()
    h.type('name', 'Grace')
    h.type('name', 'Ada')
    await sleep(DEBOUNCE * 4)
    expect(h.dirtyChange).not.toHaveBeenCalled()
  })

  req('FCS-8-dirty-debounce', 'MUST', 'never the same value twice', async () => {
    const h = await open()
    h.type('name', 'Grace')
    await notified(h, true)
    h.type('name', 'Linus')
    await sleep(DEBOUNCE * 3)
    expect(h.dirtyChange).toHaveBeenCalledTimes(1)
    h.type('name', 'Ada')
    await notified(h, true, false)
  })

  req('FCS-8-dirty-debounce', 'MUST', 'no call while clean', async () => {
    const h = await open()
    h.type('name', 'Ada')
    await sleep(DEBOUNCE * 4)
    expect(h.dirtyChange).not.toHaveBeenCalled()
  })

  req('FCS-4-default-debounce', 'MUST', async () => {
    const h = await ctx.open()
    const start = performance.now()
    h.type('name', 'Grace')
    await sleep(200)
    expect(h.dirtyChange).not.toHaveBeenCalled()
    await notified(h, true)
    const elapsed = h.dirtyLog[0]!.at - start
    expect(elapsed).toBeGreaterThanOrEqual(299)
    expect(elapsed).toBeLessThan(600)
  })

  // ── Recapturing the baseline ───────────────────────────────────────
  req('FCS-8-recapture-notifies', 'MUST', 'reports false at once after success', async () => {
    const submission = deferred<SubmitResult>()
    const h = await open({ onSubmit: () => submission.promise, debounceMs: 200 })
    h.type('name', 'Grace')
    await notified(h, true)
    h.form().requestSubmit()
    await h.flush()
    const settledAt = performance.now()
    submission.resolve({ status: 'success' })
    await notified(h, true, false)
    expect(h.dirtyLog[1]!.at - settledAt, 'without waiting for debounceMs').toBeLessThan(100)
  })

  req('FCS-8-recapture-notifies', 'MUST', 'success cancels a pending call', async () => {
    const h = await open({ onSubmit: () => ({ status: 'success' }) })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await h.settledWith('success')
    await sleep(DEBOUNCE * 4)
    expect(h.dirtyChange).not.toHaveBeenCalled()
  })

  req('FCS-8-recapture-notifies', 'MUST', 'resetDirtyBaseline cancels a pending call', async () => {
    const h = await open()
    h.type('name', 'Grace')
    h.actions.resetDirtyBaseline()
    await sleep(DEBOUNCE * 4)
    expect(h.dirtyChange).not.toHaveBeenCalled()
  })

  req('FCS-8-closing-cancels-notify', 'MUST', async () => {
    const h = await open()
    h.type('name', 'Grace')
    await h.update({ open: false })
    await sleep(DEBOUNCE * 2)
    expect(h.dirtyChange).not.toHaveBeenCalled()
  })

  for (const detail of ['after closing', 'during closing'] as const) {
    req('FCS-8-dirty-notify-reopen', 'MUST', `reopened ${detail}`, async () => {
      const h = await open({ debounceMs: 1000 })
      h.type('name', 'Grace')
      await notified(h, true)
      await h.update({ open: false })
      if (detail === 'after closing') await h.closed()
      const reopenedAt = performance.now()
      await h.update({ open: true })
      await notified(h, true, false)
      expect(h.dirtyLog[1]!.at - reopenedAt, 'well before debounceMs').toBeLessThan(500)
    })
  }

  // ── resetDirtyBaseline ─────────────────────────────────────────────
  const reset = async (h: Harness): Promise<void> => {
    h.actions.resetDirtyBaseline()
    await h.flush()
    await settle()
  }

  req('FCS-8-reset-baseline', 'MUST', 'in idle', async () => {
    const h = await open()
    h.type('name', 'Grace')
    await reset(h)
    expect(h.state().isDirty).toBe(false)
    h.type('name', 'Ada')
    expect(h.state().isDirty, 'the old initial value now differs').toBe(true)
  })

  req('FCS-8-reset-baseline', 'MUST', 'while confirming a close', async () => {
    const answer = deferred<boolean>()
    const h = await open({ onCloseStart: () => answer.promise })
    h.type('name', 'Grace')
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalled(), wait)
    await reset(h)
    expect(h.state().isDirty).toBe(false)
  })

  req('FCS-8-reset-baseline-ignored', 'MUST', 'while submitting', async () => {
    const submission = deferred<SubmitResult>()
    const h = await open({ onSubmit: () => submission.promise })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await h.flush()
    await reset(h)
    submission.resolve({ status: 'error', errors: { global: ['No'] } })
    await h.settledWith('error')
    expect(h.state().isDirty).toBe(true)
  })

  req('FCS-8-reset-baseline-ignored', 'MUST', 'once closed', async () => {
    const h = await open()
    h.type('name', 'Grace')
    await h.update({ open: false })
    await h.closed()
    const before = h.state().isDirty
    await reset(h)
    expect(h.state().isDirty).toBe(before)
    expect(h.dirtyChange).not.toHaveBeenCalled()
  })

  /** A field whose default value the consumer replaces after opening, as when values load. */
  async function loadable(props: Partial<SpecProps> = {}) {
    const source = { value: 'Ada' }
    const h = await ctx.open({
      props: { debounceMs: DEBOUNCE, closeOnSuccess: false, ...props },
      slots: { content: () => field('Name', 'name', { value: source.value }) },
    })
    /** Not awaited: the change is made, but may not be in the DOM yet. */
    const load = (): void => {
      source.value = 'Loaded'
      void h.update({ title: 'Loaded' })
    }
    const expectCleanWithLoadedValue = async (): Promise<void> => {
      await h.flush()
      await settle()
      expect(h.control('name').value, 'the fixture re-rendered').toBe('Loaded')
      fire(h.control('name'), 'input')
      expect(h.state().isDirty).toBe(false)
    }
    return { h, load, expectCleanWithLoadedValue }
  }

  req('FCS-8-reset-includes-pending', 'MUST', async () => {
    const { h, load, expectCleanWithLoadedValue } = await loadable()
    load()
    h.actions.resetDirtyBaseline()
    await expectCleanWithLoadedValue()
  })

  req('FCS-8-recapture-includes-pending', 'MUST', async () => {
    let onSubmit = (): void => {}
    const { h, load, expectCleanWithLoadedValue } = await loadable({
      onSubmit: () => {
        onSubmit()
        return { status: 'success' }
      },
    })
    onSubmit = load
    h.form().requestSubmit()
    await h.settledWith('success')
    await expectCleanWithLoadedValue()
  })
}
