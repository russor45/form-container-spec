/** The shared wiring for an FCS demo: the tour owns `open`. */
import { html, LitElement, nothing, type TemplateResult } from 'lit'
import type { DemoContext } from './lesson.ts'
import type { FcsFormContainer } from '@form-container-spec/lit'
import { observe, type Observer } from './observe.ts'

/** Assigns `setup` (slots and callbacks before `open`), and returns an observer of the element. */
export function mountFcs(el: FcsFormContainer, setup: Partial<FcsFormContainer>): Observer {
  Object.assign(el, setup)
  if (!el.onOpenChange) {
    el.onOpenChange = (open) => {
      el.open = open
    }
  }
  return observe(el)
}


/**
 * The FCS side of a lesson: a light-DOM element that owns one <fcs-form-container>, configures it
 * (slots and callbacks) before it ever opens, and reports its observer to the lesson.
 */
export abstract class FcsDemo extends LitElement {
  static override properties = { ctx: { attribute: false } }
  declare ctx: DemoContext

  readonly fcs: FcsFormContainer = document.createElement('fcs-form-container')
  observer?: Observer
  /** The text of the button that opens the demo. */
  openLabel = 'Open the form'

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  /** Slots, callbacks and options, assigned before the first opening. */
  abstract setup(): Partial<FcsFormContainer>

  override connectedCallback(): void {
    super.connectedCallback()
    this.setAttribute('data-demo', 'fcs')
    if (!this.observer) {
      this.observer = mountFcs(this.fcs, this.setup())
      this.observer.addEventListener('update', () => this.requestUpdate())
      this.ctx?.setObserver(this.observer)
    }
  }

  /** Runs just before an opening: apply choices made outside the demo here. */
  protected beforeOpen(): void {}

  open(): void {
    this.beforeOpen()
    this.observer?.rewrap()
    this.fcs.open = true
  }

  /** Re-renders the element's slots after the demo's own state changed. */
  protected refresh(): void {
    this.fcs.requestUpdate()
    this.requestUpdate()
  }

  protected renderControls(): unknown {
    return nothing
  }

  protected renderAfter(): unknown {
    return nothing
  }

  protected override render(): TemplateResult {
    return html`<div class="flex flex-wrap items-center gap-3">
        ${this.renderControls()}
        <button type="button" class="btn primary" data-open @click=${() => this.open()}>${this.openLabel}</button>
      </div>
      ${this.fcs} ${this.renderAfter()}`
  }
}

/** A records counter, for the lessons that count saves. */
export const createdCounter = (count: number, label = 'Records created') =>
  html`<p class="mt-3 text-sm text-muted">${label}: <strong class="text-text" data-created>${count}</strong></p>`
