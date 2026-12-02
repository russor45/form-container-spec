/** Behaviour the conformance suite does not cover, or lists as manual. */
import { Component, Directive, input, signal, viewChild, ViewEncapsulation, type OnChanges } from '@angular/core'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { CloseReason, FCS_SLOTS, FcsFormContainer, FcsPosition, SubmitResult } from '../../src/public-api'
import { buttonNamed, get, mount, settle, type, waitFor } from './harness'

@Component({
  imports: [FcsFormContainer, FCS_SLOTS],
  template: `
    <fcs-form-container #c [position]="position()" [open]="open()" [submitHandler]="submit"
      [closeOnSuccess]="closeOnSuccess" (closeRequest)="reasons.push($event.reason)">
      <ng-template fcsContent let-busy="isSubmitting">
        <input name="first" />
        <button type="button" popovertarget="tip">Help</button>
        <div popover="auto" id="tip">A tip</div>
        <fieldset>
          <legend>Colour</legend>
          <label><input type="checkbox" name="colour" value="red" />Red</label>
          <label><input type="checkbox" name="colour" value="blue" />Blue</label>
        </fieldset>
        <label>Size <select name="size"><option>Large</option></select></label>
        <span id="shadow"></span>
        @if (busy && closeWhileSettling) { <i></i> }
      </ng-template>
    </fcs-form-container>
  `,
})
class Host {
  readonly position = signal<FcsPosition>('center')
  readonly open = signal(true)
  readonly container = viewChild.required<FcsFormContainer>('c')
  readonly reasons: CloseReason[] = []
  closeOnSuccess = true
  closeWhileSettling = false
  result: SubmitResult | Promise<SubmitResult> | undefined
  readonly submit = () => this.result
}

const dialog = () => get<HTMLDialogElement>('dialog')

describe('overlay behaviour', () => {
  it('wraps Tab from the last control to the first and back, treating a radio group as one stop', async () => {
    @Component({
      imports: [FcsFormContainer, FCS_SLOTS],
      template: `
        <fcs-form-container position="right" [open]="true" [submitHandler]="noop">
          <ng-template fcsContent><input name="first" /></ng-template>
          <ng-template fcsFooter>
            <label><input type="radio" name="r" value="a" checked />A</label>
            <label><input type="radio" name="r" value="b" />B</label>
          </ng-template>
        </fcs-form-container>
      `,
    })
    class Radios {
      readonly noop = () => undefined
    }
    await mount(Radios)
    await waitFor(() => expect(document.activeElement).toBe(get('input[name="first"]')))
    await userEvent.tab({ shift: true })
    expect(document.activeElement).toBe(get('input[value="a"]'))
    await userEvent.tab()
    expect(document.activeElement).toBe(get('input[name="first"]'))
  })

  it('stays modal and open when the platform closes the dialog', async () => {
    const { app, consumer } = await mount(Host)
    dialog().close()
    await waitFor(() => expect(dialog().matches(':modal')).toBe(true))
    await settle(app)
    expect(consumer.reasons).toEqual([])
  })

  it('ignores a backdrop release that started inside the container', async () => {
    const { consumer } = await mount(Host)
    const backdrop = { bubbles: true, button: 0, clientX: 1, clientY: 1 }
    get('input[name="first"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    dialog().dispatchEvent(new MouseEvent('click', backdrop))
    expect(consumer.reasons).toEqual([])
    dialog().dispatchEvent(new PointerEvent('pointerdown', backdrop))
    dialog().dispatchEvent(new MouseEvent('click', backdrop))
    expect(consumer.reasons).toEqual(['outside'])
  })

  it('leaves Escape to an open auto popover, wherever focus is inside the container', async () => {
    const { consumer } = await mount(Host)
    await userEvent.click(buttonNamed('Help'))
    expect(get<HTMLElement>('#tip').matches(':popover-open')).toBe(true)
    await userEvent.keyboard('{Escape}')
    expect(get<HTMLElement>('#tip').matches(':popover-open')).toBe(false)
    expect(consumer.reasons).toEqual([])
    await userEvent.keyboard('{Escape}')
    expect(consumer.reasons).toEqual(['escape'])
  })

  it('requests escape when focus has fallen to the body', async () => {
    const { consumer } = await mount(Host)
    ;(document.activeElement as HTMLElement).blur()
    await userEvent.keyboard('{Escape}')
    expect(consumer.reasons).toEqual(['escape'])
  })

  it('gives Escape to the innermost of two nested containers only', async () => {
    @Component({
      imports: [FcsFormContainer, FCS_SLOTS],
      template: `
        <fcs-form-container position="right" [open]="true" [submitHandler]="noop" (closeRequest)="log.push('outer')">
          <ng-template fcsContent>
            <fcs-form-container position="center" [open]="true" [submitHandler]="noop" (closeRequest)="log.push('inner')">
              <ng-template fcsContent><input name="nested" /></ng-template>
              <ng-template fcsFooter><button type="button">Inner footer</button></ng-template>
            </fcs-form-container>
          </ng-template>
        </fcs-form-container>
      `,
    })
    class Nested {
      readonly log: string[] = []
      readonly noop = () => undefined
    }
    const { consumer } = await mount(Nested)
    // The inner container's slots are its own: the outer one keeps its default footer.
    expect(document.querySelectorAll('.fcs-submit')).toHaveLength(1)
    expect(buttonNamed('Inner footer').closest('dialog')!.querySelector(':scope > div > form .fcs-submit')).toBeNull()
    get('input[name="nested"]').focus()
    await userEvent.keyboard('{Escape}')
    expect(consumer.log).toEqual(['inner'])
  })
})

describe('focus edge cases', () => {
  it('leaves Tab inside a nested modal container to that container', async () => {
    @Component({
      imports: [FcsFormContainer, FCS_SLOTS],
      template: `
        <fcs-form-container position="right" [open]="true" [submitHandler]="noop">
          <ng-template fcsContent>
            <fcs-form-container position="center" [open]="true" [submitHandler]="noop">
              <ng-template fcsContent><input name="one" /><input name="two" /></ng-template>
              <ng-template fcsFooter />
            </fcs-form-container>
          </ng-template>
          <ng-template fcsFooter />
        </fcs-form-container>
      `,
    })
    class Nested {
      readonly noop = () => undefined
    }
    await mount(Nested)
    get('input[name="two"]').focus()
    await userEvent.tab()
    expect(document.activeElement).toBe(get('input[name="one"]'))
    await userEvent.tab()
    expect(document.activeElement).toBe(get('input[name="two"]'))
  })

  it('still moves focus in when restart() arrives before the opening has rendered', async () => {
    /** Its input changes in the render that opens the container, just after the container's own. */
    @Directive({ selector: '[restartWhen]' })
    class RestartWhen implements OnChanges {
      readonly restartWhen = input.required<boolean>()
      readonly target = input.required<FcsFormContainer>()
      ngOnChanges(): void {
        if (this.restartWhen()) this.target().restart()
      }
    }
    @Component({
      imports: [FcsFormContainer, FCS_SLOTS, RestartWhen],
      template: `
        <fcs-form-container #c position="center" [open]="open()" [submitHandler]="noop">
          <ng-template fcsContent><input name="target" /></ng-template>
        </fcs-form-container>
        <span [restartWhen]="open()" [target]="c"></span>
      `,
    })
    class Restarting {
      readonly open = signal(false)
      readonly noop = () => undefined
    }
    const { app, consumer } = await mount(Restarting)
    consumer.open.set(true)
    await settle(app)
    expect(document.activeElement).toBe(get('input[name="target"]'))
  })

  it('does not pull focus back to an inline container the user has left during a submission', async () => {
    const { app, consumer } = await mount(Host)
    consumer.position.set('inline')
    await settle(app)
    let resolve!: (result: SubmitResult) => void
    consumer.result = new Promise((done) => (resolve = done))
    get('input[name="first"]').focus()
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    ;(document.activeElement as HTMLElement).blur()
    resolve({ status: 'blocked', reason: 'No' })
    await settle(app)
    expect(document.activeElement).toBe(document.body)
  })
})

describe('exit transition', () => {
  @Component({
    imports: [FcsFormContainer, FCS_SLOTS],
    template: `
      <fcs-form-container [position]="position()" [open]="open()" [submitHandler]="noop" (closeComplete)="completed.push(1)">
        <ng-template fcsContent><input name="first" /></ng-template>
      </fcs-form-container>
    `,
    styles: `
      @keyframes leave { to { opacity: 0; } }
      [data-state='closing'].fcs-dialog,
      [data-state='closing'] .fcs-inline { animation: leave 400ms forwards; }
    `,
    encapsulation: ViewEncapsulation.None,
  })
  class Animated {
    readonly position = signal<FcsPosition>('center')
    readonly open = signal(true)
    readonly completed: number[] = []
    readonly noop = () => undefined
  }

  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  it("waits for a consumer's animation on a closing dialog", async () => {
    const { consumer } = await mount(Animated)
    consumer.open.set(false)
    await pause(150)
    expect(consumer.completed).toEqual([])
    expect(get<HTMLDialogElement>('dialog').open).toBe(true)
    await waitFor(() => expect(consumer.completed).toEqual([1]))
    expect(get<HTMLDialogElement>('dialog').open).toBe(false)
  })

  it('has none for an inline container (§8, Control Model)', async () => {
    const { app, consumer } = await mount(Animated)
    consumer.position.set('inline')
    await settle(app)
    consumer.open.set(false)
    await pause(150)
    expect(consumer.completed).toEqual([1])
  })
})

describe('inline', () => {
  it('does not request closure on Escape', async () => {
    const { app, consumer } = await mount(Host)
    consumer.position.set('inline')
    await settle(app)
    get('input[name="first"]').focus()
    await userEvent.keyboard('{Escape}')
    expect(consumer.reasons).toEqual([])
  })
})

describe('position changes', () => {
  it('keeps the same elements, and so their values and focus', async () => {
    const { app, consumer } = await mount(Host)
    const input = get('input[name="first"]')
    type('input[name="first"]', 'kept')
    input.focus()
    for (const position of ['inline', 'left', 'inline', 'center'] as const) {
      consumer.position.set(position)
      await settle(app)
      expect(get('input[name="first"]')).toBe(input)
      expect(input.value).toBe('kept')
      expect(document.activeElement).toBe(input)
      expect(input.closest('dialog') === null).toBe(position === 'inline')
    }
  })
})

describe('dirty tracking', () => {
  it('observes a composed input event from inside a shadow root', async () => {
    const { consumer } = await mount(Host)
    const shadow = get<HTMLElement>('#shadow').attachShadow({ mode: 'open' })
    const inner = document.createElement('input')
    shadow.append(inner)
    get('input[name="first"]').value = 'changed by script'
    expect(consumer.container().isDirty()).toBe(false)
    inner.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    expect(consumer.container().isDirty()).toBe(true)
  })

  it('observes an event that does not bubble', async () => {
    const { consumer } = await mount(Host)
    const input = get('input[name="first"]')
    input.value = 'x'
    input.dispatchEvent(new Event('input'))
    expect(consumer.container().isDirty()).toBe(true)
  })

  it('skips a deferred success capture, and its close, once the container has moved on (#8)', async () => {
    const { app, consumer } = await mount(Host)
    type('input[name="first"]', 'x')
    let resolve!: (result: SubmitResult) => void
    consumer.result = new Promise((done) => (resolve = done))
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    resolve({ status: 'success' })
    // Runs after the settlement is applied and before the deferred capture.
    await Promise.resolve()
    expect(consumer.container().isSubmitting()).toBe(false)
    consumer.result = new Promise(() => {})
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    expect(consumer.container().isDirty(), 'no recapture').toBe(true)
    expect(consumer.reasons, 'no close').toEqual([])
  })

  it('names a group by its legend and a labelled control by its label', async () => {
    const { app, consumer } = await mount(Host)
    consumer.result = { status: 'error', errors: { fields: { colour: 'Pick one', size: 'Too big', other: 'Odd' } } }
    get<HTMLFormElement>('form').requestSubmit()
    await settle(app)
    const items = [...document.querySelectorAll('[role="status"] li')].map((item) => item.textContent?.trim())
    expect(items).toEqual(['Colour: Pick one', 'Size: Too big', 'other: Odd'])
  })
})

describe('structure', () => {
  it('renders the regions as non-landmark elements', async () => {
    await mount(Host)
    for (const region of ['header', 'content', 'notifications', 'footer']) {
      expect(get<HTMLElement>(`.fcs-${region}`).tagName).toBe('DIV')
    }
  })

  it('gives containers in separate applications different ids', async () => {
    await mount(Host)
    await mount(Host)
    const ids = [...document.querySelectorAll('form, h2')].map((element) => element.id)
    expect(new Set(ids).size).toBe(4)
  })

  it('survives destruction while a capture is pending', async () => {
    const { app, consumer } = await mount(Host)
    consumer.container().resetDirtyBaseline()
    expect(() => app.destroy()).not.toThrow()
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
})
