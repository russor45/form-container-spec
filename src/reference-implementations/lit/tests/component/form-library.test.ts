import { html } from 'lit'
import { describe, expect, it } from 'vitest'
import type { FcsFormContainer, SubmitResult } from '../../src/index.js'
import { $, mount, region, type, wait } from './helpers.js'

const messages = (element: Element): string[] =>
  [...region(element, 'notifications').querySelectorAll('p')].map((p) => p.textContent?.trim() ?? '')

async function submit(element: FcsFormContainer): Promise<void> {
  $<HTMLFormElement>(element, 'form').requestSubmit()
  await element.updateComplete
  await wait(0)
  await element.updateComplete
}

// Spec §6, Result Handling: each field message is identified by its field's label (VV-03).
describe('default notifications', () => {
  const fails = (fields: Record<string, string>, global?: string[]) => (): SubmitResult =>
    ({ status: 'error', errors: { fields, ...(global ? { global } : {}) } })

  // Component libraries submit through a hidden native control named after the field, while the
  // <label for> points at the visible control beside it.
  it('names a hidden stand-in control by the label of the visible control beside it', async () => {
    const { element } = await mount(
      {
        slots: {
          content: () => html`
            <div>
              <label for="plan-trigger">Plan</label>
              <button id="plan-trigger" type="button" role="combobox">Choose a plan</button>
              <select name="plan" aria-hidden="true" aria-label="plan" tabindex="-1"><option value=""></option></select>
            </div>
            <div>
              <button id="terms-box" type="button" role="checkbox" aria-checked="false"></button>
              <input type="checkbox" name="terms" aria-hidden="true" aria-label="terms" tabindex="-1" />
              <label for="terms-box">I accept the terms</label>
            </div>
          `,
        },
      },
      fails({ plan: 'Choose a plan.', terms: 'Required.' }),
    )
    await submit(element)
    expect(messages(element)).toEqual(['Plan: Choose a plan.', 'I accept the terms: Required.'])
  })

  it('takes a stand-in only from form controls and interactive roles', async () => {
    const { element } = await mount(
      {
        slots: {
          content: () => html`
            <div>
              <label for="plan-trigger">Plan</label>
              <button id="plan-trigger" type="button" role="combobox">Choose a plan</button>
              <span role="img" aria-label="Decoration"></span>
              <select name="plan" aria-hidden="true" aria-label="plan" tabindex="-1"><option value=""></option></select>
            </div>
          `,
        },
      },
      fails({ plan: 'Choose a plan.' }),
    )
    await submit(element)
    expect(messages(element)).toEqual(['Plan: Choose a plan.'])
  })

  it('lists field messages in the order of their fields, then messages for unknown names', async () => {
    const { element } = await mount(
      {
        slots: {
          content: () => html`
            <label>First <input name="first" /></label>
            <label>Second <input name="second" /></label>
            <label>Third <input name="third" /></label>
          `,
        },
      },
      fails({ ghost: 'Missing', third: 'C', first: 'A', second: 'B' }, ['Try again']),
    )
    await submit(element)
    expect(messages(element)).toEqual(['Try again', 'First: A', 'Second: B', 'Third: C', 'ghost: Missing'])
  })
})

// Spec §8, Native Submission: constraint validation runs before `submit` unless it is turned off (VV-06).
describe('nativeValidation', () => {
  const slots = { content: () => html`<label>Email <input name="email" type="email" required /></label>` }

  it('lets the browser block an invalid form by default', async () => {
    const { element, submits } = await mount({ slots, closeOnSuccess: false })
    const form = $<HTMLFormElement>(element, 'form')
    expect(form.hasAttribute('novalidate')).toBe(false)
    type($<HTMLInputElement>(element, 'input[name=email]'), 'not an address')
    await submit(element)
    expect(submits).toEqual([])
  })

  it('sets novalidate when false, so onSubmit gets the invalid values', async () => {
    const { element, submits } = await mount({ slots, closeOnSuccess: false, nativeValidation: false })
    expect($<HTMLFormElement>(element, 'form').noValidate).toBe(true)
    type($<HTMLInputElement>(element, 'input[name=email]'), 'not an address')
    await submit(element)
    expect(submits).toEqual([{ email: 'not an address' }])
  })

  it('reads native-validation="false" from the attribute', async () => {
    const element = document.createElement('fcs-form-container') as FcsFormContainer
    element.setAttribute('native-validation', 'false')
    expect(element.nativeValidation).toBe(false)
  })
})

describe('the footer region (VV-12)', () => {
  /** Narrows the panel and returns its edges. */
  async function narrow(element: FcsFormContainer): Promise<DOMRect> {
    const panel = $<HTMLDialogElement>(element, 'dialog')
    panel.style.width = '280px'
    panel.style.maxWidth = '280px'
    await wait(50)
    return panel.getBoundingClientRect()
  }

  function expectInside(element: Element, panel: DOMRect): void {
    const buttons = region(element, 'footer').querySelectorAll('button')
    expect(buttons.length).toBeGreaterThan(0)
    for (const button of buttons) {
      const rect = button.getBoundingClientRect()
      expect(rect.left, `${button.textContent?.trim()}: left edge`).toBeGreaterThanOrEqual(panel.left - 0.5)
      expect(rect.right, `${button.textContent?.trim()}: right edge`).toBeLessThanOrEqual(panel.right + 0.5)
    }
  }

  it('keeps four footer buttons inside a narrow panel', async () => {
    const nowrap = 'white-space: nowrap; flex-shrink: 0'
    const { element } = await mount({
      position: 'right',
      slots: {
        content: () => html`<label>Name <input name="name" /></label>`,
        footer: () => html`
          <button type="button" style=${nowrap}>Discard changes</button>
          <button type="button" style=${nowrap}>Start over</button>
          <button type="button" style=${nowrap}>Cancel</button>
          <button type="submit" style=${nowrap}>Create project</button>
        `,
      },
    })
    expectInside(element, await narrow(element))
  })

  it('wraps the default buttons instead of letting them overflow', async () => {
    const { element } = await mount({
      position: 'right',
      cancelLabel: 'Discard every change and close',
      submitLabel: 'Create the project now',
    })
    for (const button of region(element, 'footer').querySelectorAll('button')) button.style.whiteSpace = 'nowrap'
    expectInside(element, await narrow(element))
  })
})
