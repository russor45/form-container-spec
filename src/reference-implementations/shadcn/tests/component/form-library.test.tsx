import { describe, expect, it, vi } from 'vitest'
import { Button } from '../../src/components/ui/button.js'
import { dialog, form, mount, opened, query, region, sleep, type, type Harness } from './harness.js'

/** Submits with the given outcome and waits until it has been applied. */
async function submitWith(t: Harness, outcome: unknown): Promise<void> {
  t.events.submit.mockReturnValue(Promise.resolve(outcome))
  form().requestSubmit()
  await vi.waitFor(() => expect(t.events.submit).toHaveBeenCalled())
  await vi.waitFor(() => expect(t.api.isSubmitting).toBe(false))
  await sleep(0)
}

const notifications = (): string[] =>
  Array.from(query('[data-fc-region="notifications"] [role="alert"]').querySelectorAll('li'), (li) => li.textContent?.trim() ?? '')

// Spec §6, Result Handling: each field message is identified by its field's label (VV-03).
describe('default notifications', () => {
  // Radix's Select and Checkbox submit through a hidden native control named after the field,
  // while the <label htmlFor> points at the visible control beside it.
  it('names a hidden stand-in control by the label of the visible control beside it', async () => {
    const t = mount({
      props: { closeOnSuccess: false },
      slots: {
        content: (
          <>
            <div>
              <label htmlFor="plan-trigger">Plan</label>
              <button id="plan-trigger" type="button" role="combobox">Choose a plan</button>
              <select name="plan" aria-hidden="true" aria-label="plan" tabIndex={-1}>
                <option value="" />
              </select>
            </div>
            <div>
              <button id="terms-box" type="button" role="checkbox" aria-checked="false" />
              <input type="checkbox" name="terms" aria-hidden="true" aria-label="terms" tabIndex={-1} />
              <label htmlFor="terms-box">I accept the terms</label>
            </div>
          </>
        ),
      },
    })
    await opened(t)
    await submitWith(t, { status: 'error', errors: { fields: { plan: 'Choose a plan.', terms: 'Required.' } } })
    expect(notifications()).toEqual(['Plan: Choose a plan.', 'I accept the terms: Required.'])
  })

  it('takes a stand-in only from form controls and interactive roles', async () => {
    const t = mount({
      props: { closeOnSuccess: false },
      slots: {
        content: (
          <div>
            <label htmlFor="plan-trigger">Plan</label>
            <button id="plan-trigger" type="button" role="combobox">Choose a plan</button>
            {/* Nearer to the hidden control, but not something a user operates. */}
            <span role="img" aria-label="Decoration" />
            <select name="plan" aria-hidden="true" aria-label="plan" tabIndex={-1}>
              <option value="" />
            </select>
          </div>
        ),
      },
    })
    await opened(t)
    await submitWith(t, { status: 'error', errors: { fields: { plan: 'Choose a plan.' } } })
    expect(notifications()).toEqual(['Plan: Choose a plan.'])
  })

  it('lists field messages in the order of their fields, then messages for unknown names', async () => {
    const t = mount({
      props: { closeOnSuccess: false },
      slots: {
        content: (
          <>
            <label>First <input name="first" /></label>
            <label>Second <input name="second" /></label>
            <label>Third <input name="third" /></label>
          </>
        ),
      },
    })
    await opened(t)
    await submitWith(t, {
      status: 'error',
      errors: { global: ['Try again'], fields: { ghost: 'Missing', third: 'C', first: 'A', second: 'B' } },
    })
    expect(notifications()).toEqual(['Try again', 'First: A', 'Second: B', 'Third: C', 'ghost: Missing'])
  })
})

// Spec §8, Native Submission: constraint validation runs before `submit` unless it is turned off (VV-06).
describe('nativeValidation', () => {
  const required = <label>Email <input name="email" type="email" required /></label>

  it('lets the browser block an invalid form by default', async () => {
    const t = mount({ props: { closeOnSuccess: false }, slots: { content: required } })
    await opened(t)
    expect(form().hasAttribute('novalidate')).toBe(false)
    type('email', 'not an address')
    form().requestSubmit()
    await sleep(50)
    expect(t.events.submit).not.toHaveBeenCalled()
  })

  it('sets novalidate when false, so onSubmit gets the invalid values', async () => {
    const t = mount({ props: { closeOnSuccess: false, nativeValidation: false }, slots: { content: required } })
    await opened(t)
    expect(form().noValidate).toBe(true)
    type('email', 'not an address')
    form().requestSubmit()
    await vi.waitFor(() => expect(t.events.submit).toHaveBeenCalledOnce())
    expect(t.events.submit.mock.calls[0]![0]).toEqual({ email: 'not an address' })
  })
})

describe('the footer region', () => {
  it('wraps its buttons instead of letting them overflow a narrow panel (VV-12)', async () => {
    const t = mount({
      props: { position: 'right', style: { width: 280, maxWidth: 280 } } as never,
      slots: {
        footer: () => (
          <>
            <Button type="button" variant="ghost" className="mr-auto">Discard changes</Button>
            <Button type="button" variant="outline">Start over</Button>
            <Button type="button" variant="outline">Cancel</Button>
            <Button type="submit">Create project</Button>
          </>
        ),
      },
    })
    await opened(t)
    const panel = dialog().getBoundingClientRect()
    expect(panel.width).toBeLessThanOrEqual(281)
    for (const element of region('footer').querySelectorAll('button')) {
      const rect = element.getBoundingClientRect()
      expect(rect.left, `${element.textContent}: left edge`).toBeGreaterThanOrEqual(panel.left - 0.5)
      expect(rect.right, `${element.textContent}: right edge`).toBeLessThanOrEqual(panel.right + 0.5)
    }
  })
})
