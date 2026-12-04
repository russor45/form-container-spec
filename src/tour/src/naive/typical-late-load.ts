import { html } from 'lit'
import { FakeServer } from '../lib/fake-server.ts'
import { TypicalDialog } from './typical-dialog.ts'

/**
 * Opens with empty fields and fills them when the load returns. "Unsaved changes" compares with
 * the values captured at opening, so the loaded values count as edits, and Save works before the
 * load finished.
 */
export class TypicalLateLoad extends TypicalDialog {
  dialogTitle = 'Edit contact'
  readonly server = new FakeServer()
  #initial = ''
  #unsaved = false
  #lastSaved = ''

  constructor() {
    super()
    this.server.latencyMs = 800
  }

  get #form(): HTMLFormElement | null {
    return this.querySelector('dialog form')
  }

  #values(): string {
    return JSON.stringify(Object.fromEntries(new FormData(this.#form!)))
  }

  #check(): void {
    this.#unsaved = this.#values() !== this.#initial
    this.requestUpdate()
  }

  override open(): void {
    const form = this.#form!
    form.reset()
    this.#initial = this.#values()
    this.#unsaved = false
    super.open()
    void this.server.load('ada').then((record) => {
      ;(form.elements.namedItem('name') as HTMLInputElement).value = record.name
      ;(form.elements.namedItem('email') as HTMLInputElement).value = record.email
      this.#check()
    })
  }

  async #save(event: Event): Promise<void> {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(this.#form!)) as Record<string, string>
    await this.server.save(data)
    this.#lastSaved = Object.entries(data).map(([k, v]) => `${k} "${v}"`).join(', ')
    this.close()
  }

  protected renderBody() {
    return html`<form method="dialog" @input=${() => this.#check()}>
      <label>Name <input class="field-input" name="name" autocomplete="off" /></label>
      <label>Email <input class="field-input" name="email" type="email" autocomplete="off" /></label>
      <p class="typical-status" data-unsaved ?hidden=${!this.#unsaved}>● Unsaved changes</p>
      <div class="typical-actions">
        <button type="button" class="btn" @click=${() => this.close()}>Cancel</button>
        <button type="submit" class="btn primary" @click=${(e: Event) => this.#save(e)}>Save</button>
      </div>
    </form>`
  }

  protected override renderAfter() {
    return html`<p class="mt-3 text-sm text-muted">Last saved: <span data-last-saved>${this.#lastSaved || 'nothing yet'}</span></p>`
  }
}

customElements.define('typical-late-load', TypicalLateLoad)
