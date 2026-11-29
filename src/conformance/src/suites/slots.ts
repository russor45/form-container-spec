/** Slots and the data they receive (§7, §11). */
import type { SlotData, SlotName, Slots, SubmitResult } from '../adapter.js'
import type { Context } from '../context.js'
import { deferred, precedes, settle } from '../dom.js'
import { defaultContent, fixtureButton } from '../fixtures.js'
import { el, type NodeSpec } from '../nodes.js'

const NAMES: SlotName[] = ['header', 'content', 'footer', 'notifications']

/** All four slots, each showing the state it receives and offering both actions. */
function reporting(): Slots {
  const report = (name: SlotName, data: SlotData): NodeSpec[] => [
    el('span', { 'data-fcp-id': `${name}-state` },
      `dirty:${data.isDirty} busy:${data.isSubmitting} result:${data.submitResult?.status ?? 'none'}`),
    fixtureButton(`${name}-reset`, () => data.resetDirtyBaseline()),
    fixtureButton(`${name}-close`, () => data.requestClose('close-button')),
  ]
  return {
    header: (data) => [el('h2', { id: data.titleId ?? '' }, 'Fixture title'), ...report('header', data)],
    content: (data) => [...[defaultContent(data)].flat(), ...report('content', data)],
    notifications: (data) => report('notifications', data),
    footer: (data) => [
      ...report('footer', data),
      el('button', { type: 'submit', form: data.formId ?? '', 'data-fcp-id': 'footer-submit' }, 'Send'),
    ],
  }
}

export function slots(ctx: Context): void {
  const { req, expect, vi, userEvent, adapter, wait } = ctx
  const { defaultLabels } = adapter.capabilities

  req('FCP-11-content-slot', 'MUST', async () => {
    const h = await ctx.open({ slots: reporting() })
    expect(h.form().contains(h.fixture('content-state'))).toBe(true)
  })

  for (const position of ['center', 'inline'] as const) {
    req('FCP-11-optional-slots', 'MUST', position, async () => {
      const h = await ctx.open({ position, slots: reporting() })
      const form = h.form()
      expect(precedes(h.fixture('header-state'), form), 'the header slot precedes the form').toBe(true)
      expect(h.status()!.contains(h.fixture('notifications-state'))).toBe(true)
      expect(form.contains(h.fixture('footer-state'))).toBe(true)
      expect(h.buttons(defaultLabels.submit), 'no default submit button').toHaveLength(0)
      expect(h.buttons(defaultLabels.cancel), 'no default cancel button').toHaveLength(0)
      expect(h.scope().querySelectorAll('h1, h2, h3, h4, h5, h6'), 'no default heading').toHaveLength(1)
    })
  }

  req('FCP-11-optional-slots', 'MUST', 'custom notifications replace the default messages', async () => {
    const result: SubmitResult = { status: 'blocked', reason: 'Quota exceeded' }
    const received: Array<SubmitResult | null> = []
    const h = await ctx.open({
      props: { onSubmit: () => result },
      slots: {
        notifications: (data) => {
          received.push(data.submitResult)
          return el('p', { 'data-fcp-id': 'custom' }, data.submitResult ? 'Custom message' : '')
        },
      },
    })
    h.form().requestSubmit()
    await h.settledWith('blocked')
    await vi.waitFor(() => expect(h.fixture('custom').textContent).toBe('Custom message'), wait)
    expect(received.at(-1)).toEqual(result)
    expect(h.status()!.textContent).not.toContain('Quota exceeded')
  })

  for (const footerPlacement of ['insideForm', 'outsideForm'] as const) {
    req('FCP-11-footer-form-id', 'MUST', footerPlacement, async () => {
      const h = await ctx.open({ props: { footerPlacement, closeOnSuccess: false }, slots: reporting() })
      expect(h.slot('footer').formId).toBe(h.form().id)
      expect(h.form().contains(h.fixture('footer-submit'))).toBe(footerPlacement === 'insideForm')
      await userEvent.click(h.fixture('footer-submit'))
      await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(1), wait)
    })
  }

  req('FCP-11-header-title-id', 'MUST', async () => {
    const h = await ctx.open({ slots: reporting() })
    expect(h.slot('header').titleId).toBeTruthy()
    expect(h.container().getAttribute('aria-labelledby')).toBe(h.slot('header').titleId)
  })

  for (const name of NAMES) {
    req('FCP-11-common-data', 'MUST', name, async () => {
      const h = await ctx.open({ slots: reporting() })
      const data = h.slot(name)
      expect(data.isDirty).toBe(false)
      expect(data.isSubmitting).toBe(false)
      expect(data.submitResult).toBeNull()
      expect(typeof data.resetDirtyBaseline).toBe('function')
      expect(typeof data.requestClose).toBe('function')
    })

    req('FCP-7-state-in-slots', 'MUST', name, async () => {
      const submission = deferred<SubmitResult>()
      const h = await ctx.open({ props: { onSubmit: () => submission.promise }, slots: reporting() })
      const shows = (text: string) => vi.waitFor(async () => {
        await h.flush()
        expect(h.fixture(`${name}-state`).textContent).toBe(text)
      }, wait)
      await shows('dirty:false busy:false result:none')
      h.type('name', 'Grace')
      await shows('dirty:true busy:false result:none')
      h.form().requestSubmit()
      await shows('dirty:true busy:true result:none')
      submission.resolve({ status: 'error', errors: { global: ['No'] } })
      await shows('dirty:true busy:false result:error')
    })

    req('FCP-7-actions-slots', 'MUST', name, async () => {
      const h = await ctx.open({ slots: reporting() })
      h.type('name', 'Grace')
      await h.flush()
      await userEvent.click(h.fixture(`${name}-reset`))
      await vi.waitFor(() => expect(h.state().isDirty).toBe(false), wait)
      await settle()
      await userEvent.click(h.fixture(`${name}-close`))
      await vi.waitFor(() => expect(h.openChange).toHaveBeenCalled(), wait)
      expect(h.openChange.mock.calls).toEqual([[false, { reason: 'close-button' }]])
    })
  }

  req('FCP-7-request-close-guarded', 'MUST', 'from slot content', async () => {
    const h = await ctx.open({
      props: { preventCloseWhenDirty: true },
      slots: { footer: (data) => fixtureButton('cancel', () => data.requestClose('cancel')) },
    })
    h.type('name', 'Grace')
    await h.flush()
    await userEvent.click(h.fixture('cancel'))
    await h.expectStillOpen()
    expect(h.openChange).not.toHaveBeenCalled()
  })

  req('FCP-4-default-footer-placement', 'MUST', async () => {
    const h = await ctx.open()
    expect(h.form().contains(h.submitButton())).toBe(true)
    expect(h.form().contains(h.cancelButton())).toBe(true)
  })
}
