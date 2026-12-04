import { html, LitElement, type TemplateResult } from 'lit'

let ids = 0

/**
 * The base of the "typical hand-rolled form" demos: a plain modal <dialog> with the code most apps
 * write. Each one is accessible apart from the one behaviour its lesson demonstrates.
 */
export abstract class TypicalDialog extends LitElement {
  readonly uid = `typical-${++ids}`
  openLabel = 'Open the form'
  abstract dialogTitle: string

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  override connectedCallback(): void {
    super.connectedCallback()
    this.setAttribute('data-demo', 'typical')
  }

  get dialog(): HTMLDialogElement | null {
    return this.querySelector('dialog')
  }

  open(): void {
    this.dialog?.showModal()
    this.requestUpdate()
  }

  close(): void {
    this.dialog?.close()
    this.requestUpdate()
  }

  /** What goes inside the dialog, below its title. */
  protected abstract renderBody(): TemplateResult

  protected renderControls(): unknown {
    return ''
  }

  protected renderAfter(): unknown {
    return ''
  }

  protected override render(): TemplateResult {
    return html`<div class="flex flex-wrap items-center gap-3">
        ${this.renderControls()}
        <button type="button" class="btn" data-open @click=${() => this.open()}>${this.openLabel}</button>
      </div>
      <dialog class="typical-dialog" aria-labelledby="${this.uid}-title" @close=${() => this.requestUpdate()}>
        <h2 id="${this.uid}-title">${this.dialogTitle}</h2>
        ${this.renderBody()}
      </dialog>
      ${this.renderAfter()}`
  }
}
