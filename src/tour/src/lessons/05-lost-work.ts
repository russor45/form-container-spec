import { html } from 'lit'
import type { RequestReason, SlotData } from '@form-container-spec/lit'
import { FcsDemo } from '../lib/demo.ts'
import type { Lesson } from '../lib/lesson.ts'
import { SPEC } from '../lib/spec-links.ts'
import '../naive/typical-lost-work.ts'

type Mode = 'block' | 'ask'

class LostWorkDemo extends FcsDemo {
  mode: Mode = 'block'
  inactivityMs = 10000
  #confirm: ((allowed: boolean) => void) | undefined
  #reminder = false

  setup() {
    const el = this.fcs
    return {
      position: 'right' as const,
      formTitle: 'Write a review',
      slots: {
        content: () => html`<label>Your review <textarea name="notes" rows="10"></textarea></label>`,
        notifications: () => {
          if (this.#confirm) {
            return html`<div class="confirm-bar">
              <p>Discard your changes?</p>
              <button type="button" class="btn sm" @click=${() => this.#answer(false)}>Keep editing</button>
              <button type="button" class="btn sm danger" @click=${() => this.#answer(true)}>Discard</button>
            </div>`
          }
          return this.#reminder ? html`<p class="reminder">You have unsaved changes.</p>` : ''
        },
        footer: ({ formId, requestClose }: SlotData) => html`<div class="footer-bar">
          <button type="button" class="btn sm" @click=${() => (el.open = false)}>Discard changes</button>
          <span class="flex-1"></span>
          <button type="button" class="btn sm" @click=${() => requestClose('cancel')}>Cancel</button>
          <button type="submit" class="btn sm primary" form=${formId}>Save</button>
        </div>`,
      },
      onSubmit: () => undefined,
      onDirtyChange: (dirty: boolean) => {
        if (!dirty) this.#setReminder(false)
      },
      onDirtyInactivity: () => this.#setReminder(true),
      onCloseComplete: () => {
        // "Discard changes" while asking closes without an answer: settle the question too.
        this.#confirm?.(false)
        this.#confirm = undefined
        this.#setReminder(false)
      },
    }
  }

  #setReminder(shown: boolean): void {
    this.#reminder = shown
    this.refresh()
  }

  #answer(allowed: boolean): void {
    const resolve = this.#confirm
    this.#confirm = undefined
    this.refresh()
    // The form stays editable while asking (spec §8): only a still-dirty form needs the answer.
    resolve?.(allowed || !this.fcs.isDirty)
  }

  #onCloseStart = (_reason: RequestReason): boolean | Promise<boolean> => {
    if (!this.fcs.isDirty) return true
    this.#setReminder(false)
    return new Promise<boolean>((resolve) => {
      this.#confirm = resolve
      this.refresh()
    })
  }

  protected override beforeOpen(): void {
    const el = this.fcs
    el.preventCloseWhenDirty = this.mode === 'block'
    el.onCloseStart = this.mode === 'ask' ? this.#onCloseStart : undefined
    el.dirtyInactivityMs = this.inactivityMs
  }

  protected override renderControls() {
    const option = (value: Mode, label: string) => html`<label
      ><input
        type="radio"
        name="lost-work-mode"
        value=${value}
        .checked=${this.mode === value}
        @change=${() => {
          this.mode = value
          this.requestUpdate()
        }}
      />${label}</label
    >`
    return html`<div class="seg" role="radiogroup" aria-label="When closing with unsaved changes">
      ${option('block', 'Block')} ${option('ask', 'Ask')}
    </div>`
  }
}
customElements.define('l05-lost-work-demo', LostWorkDemo)

export const lostWork: Lesson = {
  slug: 'lost-work',
  number: 5,
  title: 'They closed it and lost 10 minutes of work',
  why: 'One stray Escape, one click on the backdrop, and a long review is gone without a word. Guarding every way out by hand is tedious, so most forms do not.',
  steps: [
    { text: 'Type something in both forms, then press Escape or click the backdrop.', done: (log) => log.some((e) => e.kind === 'dirty-change' && e.detail === 'true') },
    { text: 'Choose "Ask", open FormContainer again, type, and press Escape.', done: (log) => log.some((e) => e.kind === 'close-start') },
    { text: 'Leave it dirty and untouched for 10 seconds.', done: (log) => log.some((e) => e.kind === 'dirty-inactivity') },
  ],
  demo: (ctx) => html`<tour-compare
    .typical=${html`<typical-lost-work></typical-lost-work>`}
    .fcs=${html`<l05-lost-work-demo .ctx=${ctx}></l05-lost-work-demo>`}
  ></tour-compare>`,
  whatHappened:
    'Escape, a backdrop click and Cancel are close requests, and each carries a reason. With preventCloseWhenDirty they are refused while the form is dirty; a "Discard changes" button sets open to false, which bypasses the guard. With onCloseStart you decide, even asynchronously with your own UI. And dirtyInactivityMs plus onDirtyInactivity tells you when someone left changes sitting unsaved.',
  code: {
    source: `<FormContainer
  position="right"
  preventCloseWhenDirty            // "Block": refuse close requests while dirty
  onCloseStart={(reason) => confirmDiscard()}   // "Ask": resolve true to close
  dirtyInactivityMs={10_000}
  onDirtyInactivity={() => setReminder(true)}
  footer={({ formId }) => (
    <>
      <button onClick={() => setOpen(false)}>Discard changes</button>
      <button type="submit" form={formId}>Save</button>
    </>
  )}
>
  <textarea name="notes" />
</FormContainer>`,
    highlight: [3, 4, 5, 6, 9],
  },
  settings: [['dirtyInactivityMs', '10000']],
  more: [{ label: '§8 Dirty Inactivity', href: `${SPEC}#dirty-inactivity` }],
  spec: { label: '§8 Leaving a Guarded Container', href: `${SPEC}#leaving-a-guarded-container` },
}
