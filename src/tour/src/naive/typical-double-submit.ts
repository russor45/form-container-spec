import { html } from 'lit'
import { createdCounter } from '../lib/demo.ts'
import { FakeServer } from '../lib/fake-server.ts'
import { TypicalDialog } from './typical-dialog.ts'

/** Save is never disabled while the request is in flight, so every click creates a record. */
export class TypicalDoubleSubmit extends TypicalDialog {
  dialogTitle = 'New contact'
  readonly server = new FakeServer()

  constructor() {
    super()
    this.server.latencyMs = 1500
    this.server.addEventListener('change', () => this.requestUpdate())
  }

  async #save(event: Event): Promise<void> {
    event.preventDefault()
    const form = (event.currentTarget as HTMLButtonElement).form!
    await this.server.save(Object.fromEntries(new FormData(form)))
    this.close()
  }

  protected renderBody() {
    return html`<form method="dialog">
      <label>Name <input class="field-input" name="name" autocomplete="off" /></label>
      <div class="typical-actions">
        <button type="button" class="btn" @click=${() => this.close()}>Cancel</button>
        <button type="submit" class="btn primary" @click=${(e: Event) => this.#save(e)}>Save</button>
      </div>
    </form>`
  }

  protected override renderAfter() {
    return createdCounter(this.server.created)
  }
}

customElements.define('typical-double-submit', TypicalDoubleSubmit)
