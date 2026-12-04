import { html } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { TypicalDialog } from './typical-dialog.ts'

const POSITIONS = ['center', 'right', 'bottom'] as const

/**
 * A "Dialog vs Drawer component" swap: each position is a different component, so switching
 * remounts the form, and whatever was typed is gone.
 */
export class TypicalReposition extends TypicalDialog {
  dialogTitle = 'Edit profile'
  position: (typeof POSITIONS)[number] = 'center'

  protected renderBody() {
    return html`<fieldset class="typical-positions">
        <legend>Show as</legend>
        ${POSITIONS.map(
          (p) => html`<label class="inline-label"
            ><input
              type="radio"
              name="${this.uid}-position"
              value=${p}
              .checked=${this.position === p}
              @change=${() => {
                this.position = p
                this.dialog!.dataset.position = p
                this.requestUpdate()
              }}
            />
            ${p}</label
          >`,
        )}
      </fieldset>
      ${keyed(
        this.position,
        html`<form method="dialog">
          <label>Name <input class="field-input" name="name" autocomplete="off" /></label>
          <label>Email <input class="field-input" name="email" type="email" autocomplete="off" /></label>
          <div class="typical-actions"><button class="btn primary">Done</button></div>
        </form>`,
      )}`
  }
}

customElements.define('typical-reposition', TypicalReposition)
