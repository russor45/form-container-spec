import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { Observer } from '../lib/observe.ts'

const MAX_ENTRIES = 50

/** Live state and an event log for one FCS demo. */
export class TourInspector extends LitElement {
  static override properties = { observer: { attribute: false }, extra: { attribute: false } }
  declare observer: Observer | undefined
  /** Extra rows, for example a setting the lesson wants visible. */
  declare extra: Array<[string, string]>
  readonly #onUpdate = () => this.requestUpdate()

  constructor() {
    super()
    this.extra = []
  }

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('observer')) {
      ;(changed.get('observer') as Observer | undefined)?.removeEventListener('update', this.#onUpdate)
      this.observer?.addEventListener('update', this.#onUpdate)
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.observer?.removeEventListener('update', this.#onUpdate)
  }

  protected override render() {
    const snap = this.observer?.snapshot()
    const log = this.observer?.log ?? []
    const entries = log.slice(-MAX_ENTRIES).reverse()
    const start = log[0]?.at ?? 0
    const state = snap?.state ?? 'closed'
    return html`<div class="inspector card">
      <div class="inspector-head">
        <span class="text-xs font-semibold uppercase tracking-wider text-muted">Live inspector</span>
        <span class="state-badge" data-state-badge data-value=${state}>state: <strong>${state}</strong></span>
      </div>
      <dl class="inspector-rows">
        <div><dt>isDirty</dt><dd>${String(snap?.isDirty ?? false)}</dd></div>
        <div><dt>isSubmitting</dt><dd>${String(snap?.isSubmitting ?? false)}</dd></div>
        <div><dt>submitResult</dt><dd>${snap?.submitResult?.status ?? 'null'}</dd></div>
        ${this.extra.map(([name, value]) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`)}
      </dl>
      <ol class="event-log" aria-label="Event log">
        ${entries.length
          ? entries.map(
              (entry) => html`<li>
                <span class="text-muted">+${((entry.at - start) / 1000).toFixed(2)}s</span>
                <span class="event-kind">${entry.kind}</span>
                ${entry.detail ? html`<span class="event-detail">${entry.detail}</span>` : nothing}
              </li>`,
            )
          : html`<li class="text-muted">Nothing yet. Try the demo.</li>`}
      </ol>
    </div>`
  }
}
