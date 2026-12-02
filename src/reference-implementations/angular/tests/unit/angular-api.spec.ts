import { Component, ErrorHandler, inject, signal, viewChild } from '@angular/core'
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms'
import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
  CloseReason,
  FCS_SLOTS,
  FcsFormContainer,
  FcsPosition,
  provideFormContainer,
  SubmitResult,
} from '../../src/public-api'
import { buttonNamed, get, mount, settle, type, waitFor } from './harness'

describe('two-way binding and outputs', () => {
  @Component({
    imports: [FcsFormContainer, FCS_SLOTS],
    template: `
      <p>{{ c.isDirty() }} {{ c.submitResult()?.status ?? 'none' }}</p>
      <fcs-form-container #c position="center" title="Edit item" [(open)]="open" [submitHandler]="submit"
        (closeRequest)="log.push('request:' + $event.reason)" (openChange)="log.push('open:' + $event)"
        (closeComplete)="log.push('complete')">
        <ng-template fcsContent><input name="name" value="Ada" /></ng-template>
      </fcs-form-container>
      <output>{{ c.isDirty() }} {{ c.isSubmitting() }} {{ c.submitResult()?.status ?? 'none' }}</output>
    `,
  })
  class TwoWay {
    readonly open = signal(true)
    readonly log: string[] = []
    result: SubmitResult | undefined
    readonly submit = () => this.result
  }

  it('closes through [(open)], with the reason emitted first', async () => {
    const { app, consumer } = await mount(TwoWay)
    buttonNamed('Cancel').click()
    await waitFor(() => expect(consumer.log).toEqual(['request:cancel', 'open:false', 'complete']))
    await settle(app)
    expect(consumer.open()).toBe(false)
    expect(get<HTMLDialogElement>('dialog').open).toBe(false)
  })

  it('lets the consumer template react to the state signals', async () => {
    const errors = vi.spyOn(console, 'error')
    const { app, consumer } = await mount(TwoWay)
    consumer.result = { status: 'blocked', reason: 'No' }
    type('input[name="name"]', 'Grace')
    await settle(app)
    expect(get<HTMLElement>('output').textContent).toBe('true false none')
    buttonNamed('Save').click()
    await settle(app)
    expect(get<HTMLElement>('output').textContent).toBe('true false blocked')
    consumer.open.set(false)
    await settle(app)
    consumer.open.set(true)
    await settle(app)
    expect(get<HTMLElement>('output').textContent).toBe('false false none')
    expect(get<HTMLElement>('p').textContent).toBe('false none')
    expect(errors).not.toHaveBeenCalled()
    errors.mockRestore()
  })

  it('does not put a title attribute, and so a tooltip, on the host', async () => {
    await mount(TwoWay)
    expect(get<HTMLElement>('fcs-form-container').hasAttribute('title')).toBe(false)
    expect(get<HTMLElement>('h2').textContent?.trim()).toBe('Edit item')
  })
})

describe('slot content', () => {
  @Component({
    selector: 'inner-field',
    template: `<input name="inner" /><button type="button" (click)="container.requestClose('cancel')">Leave</button>`,
  })
  class InnerField {
    readonly container = inject(FcsFormContainer)
  }

  @Component({
    imports: [FcsFormContainer, FCS_SLOTS, InnerField],
    template: `
      <fcs-form-container position="inline" [open]="true" [submitHandler]="noop" (closeRequest)="reasons.push($event.reason)">
        <ng-template fcsContent let-dirty="isDirty" let-data>
          <inner-field />
          <p id="state">{{ dirty }}/{{ data.isDirty }}</p>
        </ng-template>
        <ng-template fcsFooter let-formId="formId"><button type="submit" [attr.form]="formId">Go</button></ng-template>
      </fcs-form-container>
    `,
  })
  class Slotted {
    readonly reasons: CloseReason[] = []
    readonly noop = () => undefined
  }

  it('gets typed template context, keeps its elements across state changes, and can inject the container', async () => {
    const { app, consumer } = await mount(Slotted)
    const input = get('input[name="inner"]')
    type('input[name="inner"]', 'x')
    await settle(app)
    expect(get<HTMLElement>('#state').textContent).toBe('true/true')
    expect(get('input[name="inner"]')).toBe(input)
    expect(buttonNamed('Go').getAttribute('form')).toBe(get<HTMLFormElement>('form').id)
    buttonNamed('Leave').click()
    expect(consumer.reasons).toEqual(['cancel'])
  })
})

describe('a missing content slot', () => {
  @Component({
    imports: [FcsFormContainer],
    template: `
      <fcs-form-container position="inline" [open]="true" [submitHandler]="noop">
        <input name="projected" />
      </fcs-form-container>
    `,
  })
  class Projected {
    readonly noop = () => undefined
  }

  it('warns in development, because plain child elements are not rendered', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await mount(Projected)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('fcsContent'))
    warn.mockRestore()
  })
})

describe('framework-deferred writes', () => {
  @Component({
    imports: [FcsFormContainer, FCS_SLOTS, FormsModule],
    template: `
      <fcs-form-container #c position="inline" [open]="open()" [submitHandler]="submit" [closeOnSuccess]="false">
        <ng-template fcsContent>
          <input name="name" [ngModel]="name()" [ngModelOptions]="{ standalone: true }" />
        </ng-template>
      </fcs-form-container>
    `,
  })
  class Templated {
    readonly name = signal('Ada')
    readonly open = signal(true)
    readonly container = viewChild.required<FcsFormContainer>('c')
    onSubmit = (): void => {}
    readonly submit = () => this.onSubmit()
  }

  const expectCleanWith = async (value: string, consumer: Templated) => {
    expect(get('input[name="name"]').value).toBe(value)
    get('input[name="name"]').dispatchEvent(new Event('input', { bubbles: true }))
    expect(consumer.container().isDirty()).toBe(false)
  }

  it('takes the opening baseline after NgModel has written the value', async () => {
    const { consumer } = await mount(Templated)
    await expectCleanWith('Ada', consumer)
  })

  it('includes an NgModel write still pending at resetDirtyBaseline()', async () => {
    const { app, consumer } = await mount(Templated)
    consumer.name.set('Loaded')
    consumer.container().resetDirtyBaseline()
    await settle(app)
    await expectCleanWith('Loaded', consumer)
  })

  it('includes an NgModel write made by the submit handler in the success recapture', async () => {
    const { app, consumer } = await mount(Templated)
    consumer.onSubmit = () => consumer.name.set('Saved')
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    await expectCleanWith('Saved', consumer)
  })

  it('re-creates content on a new opening', async () => {
    const { app, consumer } = await mount(Templated)
    const first = get('input[name="name"]')
    consumer.open.set(false)
    await settle(app)
    consumer.open.set(true)
    await settle(app)
    expect(get('input[name="name"]')).not.toBe(first)
  })
})

describe('reactive forms in the content slot', () => {
  @Component({
    imports: [FcsFormContainer, FCS_SLOTS, ReactiveFormsModule],
    template: `
      <fcs-form-container #c position="center" [open]="true" [submitHandler]="submit" [closeOnSuccess]="false">
        <ng-template fcsContent>
          <div [formGroup]="form"><input name="email" formControlName="email" /></div>
        </ng-template>
      </fcs-form-container>
    `,
  })
  class Reactive {
    readonly form = new FormGroup({ email: new FormControl('ada@example.com') })
    readonly container = viewChild.required<FcsFormContainer>('c')
    readonly sent: unknown[] = []
    readonly submit = (data: Record<string, unknown>) => void this.sent.push(data)
  }

  it('submits the DOM values, tracks typing, and rebaselines script changes on request', async () => {
    const { app, consumer } = await mount(Reactive)
    await userEvent.fill(get('input[name="email"]'), 'grace@example.com')
    expect(consumer.form.value.email).toBe('grace@example.com')
    expect(consumer.container().isDirty()).toBe(true)
    consumer.form.setValue({ email: 'loaded@example.com' })
    consumer.container().resetDirtyBaseline()
    await settle(app)
    expect(consumer.container().isDirty()).toBe(false)
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    expect(consumer.sent).toEqual([{ email: 'loaded@example.com' }])
  })
})

describe('configuration', () => {
  @Component({
    imports: [FcsFormContainer, FCS_SLOTS],
    template: `
      <fcs-form-container [position]="position()" mobilePosition="top" [open]="true" [submitHandler]="submit">
        <ng-template fcsContent><input name="name" /></ng-template>
      </fcs-form-container>
    `,
  })
  class Configured {
    readonly position = signal<FcsPosition>('left')
    readonly submit = (): SubmitResult => ({ status: 'error', errors: {}, retryable: true })
  }

  it('uses the provided labels', async () => {
    const { app } = await mount(Configured, [
      provideFormContainer({ labels: { title: 'Formulaire', submit: 'Enregistrer', cancel: 'Annuler', retry: 'Réessayer' } }),
    ])
    expect(get<HTMLElement>('h2').textContent?.trim()).toBe('Formulaire')
    buttonNamed('Annuler')
    buttonNamed('Enregistrer').click()
    await settle(app)
    buttonNamed('Réessayer')
  })

  it('uses the provided breakpoint', async () => {
    await page.viewport(900, 800)
    const { app } = await mount(Configured, [provideFormContainer({ mobileBreakpoint: 1000 })])
    expect(get<HTMLElement>('dialog').dataset['position']).toBe('top')
    await page.viewport(1000, 800)
    await waitFor(() => expect(get<HTMLElement>('dialog').dataset['position']).toBe('left'))
    await settle(app)
    await page.viewport(1280, 800)
  })

  it('warns in development about mixing inline and positioned values', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { app, consumer } = await mount(Configured)
    expect(warn).not.toHaveBeenCalled()
    consumer.position.set('inline')
    await settle(app)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('mobilePosition'))
    warn.mockRestore()
  })
})

describe('handler failures', () => {
  @Component({
    imports: [FcsFormContainer, FCS_SLOTS],
    template: `
      <fcs-form-container position="inline" [open]="true" [submitHandler]="submit">
        <ng-template fcsContent><input name="name" /></ng-template>
      </fcs-form-container>
    `,
  })
  class Failing {
    readonly submit = () => Promise.reject(new Error('boom'))
  }

  it('reports the exception to the ErrorHandler and shows a generic message', async () => {
    const handled: unknown[] = []
    const { app } = await mount(Failing, [
      { provide: ErrorHandler, useValue: { handleError: (error: unknown) => handled.push(error) } },
    ])
    buttonNamed('Save').click()
    await settle(app)
    expect(handled).toEqual([new Error('boom')])
    expect(get<HTMLElement>('[role="status"]').textContent).not.toContain('boom')
    expect(get<HTMLElement>('[role="status"]').textContent?.trim()).not.toBe('')
  })
})
