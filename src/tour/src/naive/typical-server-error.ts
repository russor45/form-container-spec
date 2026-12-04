import { html } from 'lit'
import { FakeServer } from '../lib/fake-server.ts'
import { outcomeSelect } from '../lib/outcome-select.ts'
import { TypicalDialog } from './typical-dialog.ts'

/** The usual catch block: the raw error goes to the console and to a status line, bound to no field. */
export class TypicalServerError extends TypicalDialog {
  dialogTitle = 'New contact'
  readonly server = new FakeServer()
  status = ''

  constructor() {
    super()
    this.server.latencyMs = 400
  }

  async #save(event: Event): Promise<void> {
    event.preventDefault()
    const form = (event.currentTarget as HTMLButtonElement).form!
    this.status = 'Saving…'
    this.requestUpdate()
    try {
      await this.server.save(Object.fromEntries(new FormData(form)))
      this.status = ''
      this.close()
    } catch (e) {
      this.status = String(e)
      console.error(e)
    }
    this.requestUpdate()
  }

  protected override renderControls() {
    return outcomeSelect(this.server, ['succeed', 'reject-email', 'deny', 'crash'])
  }

  protected renderBody() {
    return html`<form method="dialog">
      <label>Name <input class="field-input" name="name" autocomplete="off" /></label>
      <label>Email <input class="field-input" name="email" type="email" autocomplete="off" /></label>
      <p class="typical-status" data-status role="status">${this.status}</p>
      <div class="typical-actions">
        <button type="button" class="btn" @click=${() => this.close()}>Cancel</button>
        <button type="submit" class="btn primary" @click=${(e: Event) => this.#save(e)}>Save</button>
      </div>
    </form>`
  }
}

customElements.define('typical-server-error', TypicalServerError)
