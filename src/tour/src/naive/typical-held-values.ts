import { html, nothing } from 'lit'
import { tagList, type TaskValues, savedTask } from '../lib/tag-list.ts'
import { TypicalDialog } from './typical-dialog.ts'

/**
 * It guards against losing changes by comparing FormData. The tag picker keeps its value in
 * JavaScript, so FormData never changes when a tag does, and Escape throws the tag away.
 */
export class TypicalHeldValues extends TypicalDialog {
  dialogTitle = 'Edit task'
  #values: TaskValues = savedTask()
  /** The form's entries when it opened. */
  #opened = ''
  #warn = false

  #entries(): string {
    return JSON.stringify([...new FormData(this.querySelector('form')!)])
  }

  override open(): void {
    this.#values = savedTask()
    this.#warn = false
    this.querySelector('form')?.reset()
    super.open()
    this.#opened = this.#entries()
  }

  #requestClose(): void {
    if (this.#entries() === this.#opened) {
      this.close()
      return
    }
    this.#warn = true
    this.requestUpdate()
  }

  protected renderBody() {
    return html`<form
      method="dialog"
      @keydown=${(event: KeyboardEvent) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        this.#requestClose()
      }}
    >
      <label>Title <input class="field-input" name="title" value="Release notes" autocomplete="off" /></label>
      ${tagList(this.#values.tags, (tags) => {
        this.#values = { ...this.#values, tags }
        this.requestUpdate()
      })}
      ${this.#warn
        ? html`<p role="alert">You have unsaved changes.
            <button type="button" class="btn sm" @click=${() => this.close()}>Discard changes</button></p>`
        : nothing}
      <div class="typical-actions">
        <button type="button" class="btn" @click=${() => this.#requestClose()}>Cancel</button>
        <button class="btn primary">Save</button>
      </div>
    </form>`
  }
}

customElements.define('typical-held-values', TypicalHeldValues)
