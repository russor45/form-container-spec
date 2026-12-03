/** Field labels for component-library controls (VV-03), turning off browser validation (VV-06) and a footer that wraps (VV-12). */
import { Component, signal } from '@angular/core'
import { describe, expect, it } from 'vitest'
import { FCS_SLOTS, FcsFormContainer, SubmitResult, type SubmitData } from '../../src/public-api'
import { get, mount, settle, type } from './harness'

const items = (): Array<string | undefined> =>
  [...document.querySelectorAll('[role="status"] li')].map((item) => item.textContent?.trim())

// Component libraries submit through a hidden native control named after the field, while the
// <label for> points at the visible control beside it.
@Component({
  imports: [FcsFormContainer, FCS_SLOTS],
  template: `
    <fcs-form-container position="center" [open]="true" [submitHandler]="submit" [closeOnSuccess]="false">
      <ng-template fcsContent>
        <div>
          <label for="plan-trigger">Plan</label>
          <button id="plan-trigger" type="button" role="combobox">Choose a plan</button>
          <span role="img" aria-label="Decoration"></span>
          <select name="plan" aria-hidden="true" aria-label="plan" tabindex="-1"><option value=""></option></select>
        </div>
        <div>
          <button id="terms-box" type="button" role="checkbox" aria-checked="false"></button>
          <input type="checkbox" name="terms" aria-hidden="true" aria-label="terms" tabindex="-1" />
          <label for="terms-box">I accept the terms</label>
        </div>
      </ng-template>
    </fcs-form-container>
  `,
})
class StandIns {
  readonly submit = (): SubmitResult => ({ status: 'error', errors: { fields: { plan: 'Choose a plan.', terms: 'Required.' } } })
}

@Component({
  imports: [FcsFormContainer, FCS_SLOTS],
  template: `
    <fcs-form-container position="center" [open]="true" [submitHandler]="submit" [closeOnSuccess]="false">
      <ng-template fcsContent>
        <label>First <input name="first" /></label>
        <label>Second <input name="second" /></label>
        <label>Third <input name="third" /></label>
      </ng-template>
    </fcs-form-container>
  `,
})
class Ordered {
  readonly submit = (): SubmitResult => ({
    status: 'error',
    errors: { global: ['Try again'], fields: { ghost: 'Missing', third: 'C', first: 'A', second: 'B' } },
  })
}

describe('default notifications (§6, Result Handling)', () => {
  it('names a hidden stand-in control by the label of the visible control beside it, skipping non-interactive roles', async () => {
    const { app } = await mount(StandIns)
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    expect(items()).toEqual(['Plan: Choose a plan.', 'I accept the terms: Required.'])
  })

  it('lists field messages in the order of their fields, then messages for unknown names', async () => {
    const { app } = await mount(Ordered)
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    expect(items()).toEqual(['Try again', 'First: A', 'Second: B', 'Third: C', 'ghost: Missing'])
  })
})

@Component({
  imports: [FcsFormContainer, FCS_SLOTS],
  template: `
    <fcs-form-container position="center" [open]="true" [submitHandler]="submit" [closeOnSuccess]="false"
      [nativeValidation]="native()">
      <ng-template fcsContent>
        <label>Email <input name="email" type="email" required /></label>
      </ng-template>
    </fcs-form-container>
  `,
})
class Validated {
  readonly native = signal<boolean | undefined>(undefined)
  readonly submits: SubmitData[] = []
  readonly submit = (data: SubmitData) => {
    this.submits.push(data)
  }
}

// Four buttons that keep their width, as a component library's buttons do.
@Component({
  imports: [FcsFormContainer, FCS_SLOTS],
  template: `
    <fcs-form-container position="right" [open]="true" [submitHandler]="submit">
      <ng-template fcsContent><label>Name <input name="name" /></label></ng-template>
      <ng-template fcsFooter>
        <button type="button" style="white-space: nowrap; flex-shrink: 0">Discard changes</button>
        <button type="button" style="white-space: nowrap; flex-shrink: 0">Start over</button>
        <button type="button" style="white-space: nowrap; flex-shrink: 0">Cancel</button>
        <button type="submit" style="white-space: nowrap; flex-shrink: 0">Create project</button>
      </ng-template>
    </fcs-form-container>
  `,
})
class FourButtons {
  readonly submit = () => undefined
}

describe('the footer region (VV-12)', () => {
  it('wraps its buttons instead of letting them overflow a narrow panel', async () => {
    const { app } = await mount(FourButtons)
    const dialog = get<HTMLDialogElement>('dialog')
    dialog.style.width = '280px'
    dialog.style.maxWidth = '280px'
    await settle(app)
    const panel = dialog.getBoundingClientRect()
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('.fcs-footer button')]
    expect(buttons).toHaveLength(4)
    for (const button of buttons) {
      const rect = button.getBoundingClientRect()
      expect(rect.left, `${button.textContent?.trim()}: left edge`).toBeGreaterThanOrEqual(panel.left - 0.5)
      expect(rect.right, `${button.textContent?.trim()}: right edge`).toBeLessThanOrEqual(panel.right + 0.5)
    }
  })
})

describe('nativeValidation (§8, Native Submission)', () => {
  it('lets the browser block an invalid form by default', async () => {
    const { app, consumer } = await mount(Validated)
    expect(get<HTMLFormElement>('form').hasAttribute('novalidate')).toBe(false)
    type('input[name="email"]', 'not an address')
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    expect(consumer.submits).toEqual([])
  })

  it('sets novalidate when false, so the submit handler gets the invalid values', async () => {
    const { app, consumer, element } = await mount(Validated)
    consumer.native.set(false)
    await settle(app)
    expect(element.querySelector('form')!.noValidate).toBe(true)
    type('input[name="email"]', 'not an address')
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    expect(consumer.submits).toEqual([{ email: 'not an address' }])
  })
})
