import { html, nothing } from 'lit'
import { TypicalDialog } from './typical-dialog.ts'

/** Escape and a backdrop click close it, and the content only exists while it is open. */
export class TypicalLostWork extends TypicalDialog {
  dialogTitle = 'Write a review'
  #open = false

  override open(): void {
    this.#open = true
    super.open()
  }

  override connectedCallback(): void {
    super.connectedCallback()
    this.addEventListener('close', () => {
      this.#open = false
      this.requestUpdate()
    }, true)
  }

  #onClick(event: MouseEvent): void {
    const dialog = event.currentTarget as HTMLDialogElement
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
    if (outside) this.close()
  }

  protected override firstUpdated(): void {
    this.dialog!.addEventListener('click', (e) => this.#onClick(e))
  }

  protected renderBody() {
    return this.#open
      ? html`<form method="dialog">
          <label>Your review <textarea class="field-input" name="notes" rows="6"></textarea></label>
          <div class="typical-actions">
            <button type="button" class="btn" @click=${() => this.close()}>Cancel</button>
            <button class="btn primary">Save</button>
          </div>
        </form>`
      : html`${nothing}`
  }
}

customElements.define('typical-lost-work', TypicalLostWork)
