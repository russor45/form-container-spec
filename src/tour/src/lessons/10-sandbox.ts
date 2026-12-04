import { html, nothing } from 'lit'
import type { FooterPlacement, Position, SlotData } from '@form-container-spec/lit'
import { FcsDemo } from '../lib/demo.ts'
import { OUTCOME_LABELS, type Outcome } from '../lib/fake-server.ts'
import type { Lesson } from '../lib/lesson.ts'
import { saveWithOutcomes } from '../lib/save-with-outcomes.ts'
import { SPEC } from '../lib/spec-links.ts'

const POSITIONS: Position[] = ['center', 'left', 'right', 'top', 'bottom', 'inline']

interface Settings {
  position: Position
  mobilePosition: Position | ''
  footerPlacement: FooterPlacement
  closeOnSuccess: boolean
  nativeValidation: boolean
  preventCloseWhenDirty: boolean
  lazy: boolean
  debounceMs: number
  dirtyInactivityMs: number
  outcome: Outcome
  headingLevel: number
  formTitle: string
  submitLabel: string
  cancelLabel: string
}

/** Every option at once, ported from the Lit playground. Read when the visitor presses Open. */
class SandboxDemo extends FcsDemo {
  override openLabel = 'Open with these settings'
  readonly settings: Settings = {
    position: 'right',
    mobilePosition: '',
    footerPlacement: 'insideForm',
    closeOnSuccess: true,
    nativeValidation: true,
    preventCloseWhenDirty: false,
    lazy: false,
    debounceMs: 300,
    dirtyInactivityMs: 0,
    outcome: 'succeed',
    headingLevel: 2,
    formTitle: 'Edit profile',
    submitLabel: 'Save',
    cancelLabel: 'Cancel',
  }
  #reminder = false

  override connectedCallback(): void {
    this.ctx.server.latencyMs = 800
    super.connectedCallback()
  }

  setup() {
    const el = this.fcs
    return {
      slots: {
        content: ({ formId, submitResult }: SlotData) => {
          const emailError = submitResult?.status === 'error' ? submitResult.errors.fields?.['email'] : undefined
          return html`${this.#reminder ? html`<p class="reminder" role="status">You have unsaved changes.</p>` : nothing}
            <label>Name <input name="name" value="Ada Lovelace" autocomplete="off" /></label>
            <label for="${formId}-email">Email</label>
            <input
              id="${formId}-email"
              name="email"
              type="email"
              required
              value="ada@example.com"
              autocomplete="off"
              aria-invalid=${emailError ? 'true' : nothing}
              aria-describedby="${formId}-email-error"
            />
            <p id="${formId}-email-error" class="field-error">${emailError ?? ''}</p>
            <label
              >Plan
              <select name="plan">
                <option value="basic">Basic</option>
                <option value="pro">Pro</option>
              </select></label
            >
            <label class="inline-label"><input type="checkbox" name="newsletter" /> Newsletter</label>
            <p><button type="button" class="btn sm" @click=${() => (el.open = false)}>Discard changes</button></p>`
        },
      },
      onSubmit: saveWithOutcomes(this.ctx.server),
      onDirtyChange: (dirty: boolean) => {
        if (!dirty) this.#setReminder(false)
      },
      onCloseComplete: () => this.#setReminder(false),
    }
  }

  #setReminder(shown: boolean): void {
    this.#reminder = shown
    this.refresh()
  }

  protected override beforeOpen(): void {
    const s = this.settings
    const el = this.fcs
    el.position = s.position
    el.mobilePosition = s.mobilePosition || undefined
    el.footerPlacement = s.footerPlacement
    el.closeOnSuccess = s.closeOnSuccess
    el.nativeValidation = s.nativeValidation
    el.preventCloseWhenDirty = s.preventCloseWhenDirty
    el.lazy = s.lazy
    el.debounceMs = s.debounceMs
    el.dirtyInactivityMs = s.dirtyInactivityMs > 0 ? s.dirtyInactivityMs : undefined
    el.onDirtyInactivity = s.dirtyInactivityMs > 0 ? () => this.#setReminder(true) : undefined
    el.headingLevel = s.headingLevel
    el.formTitle = s.formTitle
    el.submitLabel = s.submitLabel
    el.cancelLabel = s.cancelLabel
    this.ctx.server.outcome = s.outcome
  }

  #set<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this.settings[key] = value
    this.requestUpdate()
  }

  protected override renderControls() {
    const s = this.settings
    const select = <K extends keyof Settings>(key: K, label: string, options: Array<[string, string]>, parse: (v: string) => Settings[K]) =>
      html`<label class="control"
        >${label}
        <select data-control=${key} @change=${(e: Event) => this.#set(key, parse((e.target as HTMLSelectElement).value))}>
          ${options.map(([value, text]) => html`<option value=${value} ?selected=${String(s[key]) === value}>${text}</option>`)}
        </select></label
      >`
    const check = (key: keyof Settings, label: string) =>
      html`<label class="control check"
        ><input
          type="checkbox"
          data-control=${key}
          .checked=${Boolean(s[key])}
          @change=${(e: Event) => this.#set(key, (e.target as HTMLInputElement).checked as never)}
        />
        ${label}</label
      >`
    const number = (key: 'debounceMs' | 'dirtyInactivityMs', label: string) =>
      html`<label class="control"
        >${label}
        <input
          type="number"
          min="0"
          step="100"
          data-control=${key}
          .value=${String(s[key])}
          @change=${(e: Event) => this.#set(key, Number((e.target as HTMLInputElement).value) || 0)}
      /></label>`
    const text = (key: 'formTitle' | 'submitLabel' | 'cancelLabel', label: string) =>
      html`<label class="control"
        >${label}
        <input data-control=${key} .value=${s[key]} @change=${(e: Event) => this.#set(key, (e.target as HTMLInputElement).value)}
      /></label>`
    const positions = POSITIONS.map((p): [string, string] => [p, p])
    return html`<fieldset class="sandbox-controls" data-controls ?disabled=${this.fcs.open}>
      <legend>Settings (read when you press Open)</legend>
      ${select('position', 'position', positions, (v) => v as Position)}
      ${select('mobilePosition', 'mobilePosition', [['', 'default mapping'], ...positions], (v) => v as Position | '')}
      ${select('footerPlacement', 'footerPlacement', [['insideForm', 'insideForm'], ['outsideForm', 'outsideForm']], (v) => v as FooterPlacement)}
      ${select('headingLevel', 'headingLevel', [1, 2, 3, 4, 5, 6].map((n): [string, string] => [String(n), `h${n}`]), Number)}
      ${select('outcome', 'Server will', Object.entries(OUTCOME_LABELS), (v) => v as Outcome)}
      ${number('debounceMs', 'debounceMs')} ${number('dirtyInactivityMs', 'dirtyInactivityMs (0 = off)')}
      ${text('formTitle', 'title')} ${text('submitLabel', 'submitLabel')} ${text('cancelLabel', 'cancelLabel')}
      ${check('closeOnSuccess', 'closeOnSuccess')} ${check('nativeValidation', 'nativeValidation')}
      ${check('preventCloseWhenDirty', 'preventCloseWhenDirty')} ${check('lazy', 'lazy')}
    </fieldset>`
  }
}
customElements.define('l10-sandbox-demo', SandboxDemo)

export const sandbox: Lesson = {
  slug: 'sandbox',
  number: 10,
  title: 'Sandbox: every option at once',
  why: 'Now combine them. Pick any settings, open the form, and break it any way you like: the inspector shows what the container did and why.',
  steps: [],
  bare: true,
  demo: (ctx) => html`<div class="card p-4" data-single><l10-sandbox-demo .ctx=${ctx}></l10-sandbox-demo></div>`,
  whatHappened: '',
  code: {
    source: `<FormContainer
  position="right"
  mobilePosition="bottom"
  footerPlacement="insideForm"
  title="Edit profile"
  open={open}
  onOpenChange={setOpen}
  onSubmit={(data, { submitter }) => api.save(data)}
  closeOnSuccess
  preventCloseWhenDirty
  dirtyInactivityMs={10_000}
  onDirtyInactivity={remind}
  debounceMs={300}
  lazy
>
  <ProfileFields />
</FormContainer>`,
    highlight: [],
  },
  spec: { label: '§4 API Contract', href: `${SPEC}#4-api-contract` },
}
