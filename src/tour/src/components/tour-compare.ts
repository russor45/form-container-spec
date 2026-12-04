import { html, LitElement, type TemplateResult } from 'lit'

/** "A typical hand-rolled form" beside "FormContainer"; stacked with a toggle when narrow. */
export class TourCompare extends LitElement {
  static override properties = {
    typical: { attribute: false },
    fcs: { attribute: false },
    shown: { state: true },
  }
  declare typical: TemplateResult | undefined
  declare fcs: TemplateResult | undefined
  declare shown: 'typical' | 'fcs'

  constructor() {
    super()
    this.shown = 'typical'
  }

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  protected override render() {
    const column = (name: 'typical' | 'fcs', title: string, body: unknown) =>
      html`<div class="compare-column card" data-column=${name} ?data-active=${this.shown === name}>
        <h3 class="compare-title" data-kind=${name}>${title}</h3>
        ${body}
      </div>`
    const toggle = (name: 'typical' | 'fcs', label: string) =>
      html`<button
        type="button"
        class="btn sm"
        aria-pressed=${String(this.shown === name)}
        @click=${() => (this.shown = name)}
      >
        ${label}
      </button>`
    return html`<div class="compare">
      <div class="compare-toggle" role="group" aria-label="Show">
        ${toggle('typical', 'Typical')} ${toggle('fcs', 'FormContainer')}
      </div>
      <div class="compare-grid">
        ${column('typical', 'A typical hand-rolled form', this.typical)}
        ${column('fcs', 'FormContainer', this.fcs)}
      </div>
    </div>`
  }
}
