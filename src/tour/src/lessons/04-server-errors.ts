import { html, nothing } from 'lit'
import type { SlotData, SubmitData, SubmitResult } from '@form-container-spec/lit'
import { createdCounter, FcsDemo } from '../lib/demo.ts'
import { DeniedError, ValidationError } from '../lib/fake-server.ts'
import type { Lesson } from '../lib/lesson.ts'
import { outcomeSelect } from '../lib/outcome-select.ts'
import { SPEC } from '../lib/spec-links.ts'
import '../naive/typical-server-error.ts'

class ServerErrorsDemo extends FcsDemo {
  override connectedCallback(): void {
    this.ctx.server.latencyMs = 400
    this.ctx.server.addEventListener('change', () => this.requestUpdate())
    super.connectedCallback()
  }

  setup() {
    const server = this.ctx.server
    const el = this.fcs
    return {
      position: 'right' as const,
      formTitle: 'New contact',
      slots: {
        content: ({ formId, submitResult }: SlotData) => {
          const fields = submitResult?.status === 'error' ? submitResult.errors.fields : undefined
          const emailError = fields?.['email'] ?? ''
          return html`<label for="${formId}-name">Name</label>
            <input id="${formId}-name" name="name" autocomplete="off" />
            <label for="${formId}-email">Email</label>
            <input
              id="${formId}-email"
              name="email"
              type="email"
              autocomplete="off"
              aria-invalid=${emailError ? 'true' : nothing}
              aria-describedby="${formId}-email-error"
            />
            <p id="${formId}-email-error" class="field-error">${emailError}</p>`
        },
        footer: ({ formId }: SlotData) => html`<div class="footer-bar">
          ${outcomeSelect(server)}
          <span class="flex-1"></span>
          <button type="button" class="btn sm" @click=${() => (el.open = false)}>Discard</button>
          <button type="submit" class="btn sm primary" form=${formId}>Save</button>
        </div>`,
      },
      onSubmit: async (data: SubmitData): Promise<SubmitResult | void> => {
        const outcome = server.outcome
        try {
          await server.save(data)
        } catch (error) {
          if (error instanceof ValidationError) return { status: 'error', errors: { fields: error.fields }, retryable: false }
          if (error instanceof DeniedError) return { status: 'blocked', reason: "Your account can't edit contacts." }
          if (error instanceof TypeError && outcome === 'crash') {
            return { status: 'error', errors: { global: ["We couldn't reach the server."] }, retryable: true }
          }
          throw error // the container shows its generic message, never the raw text
        }
      },
    }
  }

  protected override renderAfter() {
    return createdCounter(this.ctx.server.created)
  }
}
customElements.define('l04-server-errors-demo', ServerErrorsDemo)

export const serverErrors: Lesson = {
  slug: 'server-errors',
  number: 4,
  title: 'The server said no, and nobody saw it',
  why: 'A failed save ends up in the console, or as "TypeError: Failed to fetch" on screen. The field that caused it is never marked, and a screen reader says nothing at all.',
  steps: [
    { text: 'Pick "reject the email" and save: the error appears beside the email field.', done: (log) => log.some((e) => e.kind === 'result' && e.detail === 'error') },
    { text: 'Pick "crash", save, then pick "succeed" and press Retry.', done: (log) => log.some((e) => e.kind === 'result' && e.detail === 'success') },
    { text: 'Try "deny" and "throw raw", and compare with the typical form.', done: (log) => log.some((e) => e.kind === 'result' && (e.detail === 'blocked' || e.detail === 'throw')) },
  ],
  demo: (ctx) => html`<tour-compare
    .typical=${html`<typical-server-error></typical-server-error>`}
    .fcs=${html`<l04-server-errors-demo .ctx=${ctx}></l04-server-errors-demo>`}
  ></tour-compare>`,
  whatHappened:
    'onSubmit returns a SubmitResult instead of throwing: success, error (with field errors and a retryable flag) or blocked (with a reason). Field errors reach your content slot, so the message sits beside its field; every message is also announced in the live notifications region. A thrown exception becomes a generic message, so raw error text never reaches users, and the form stays open with their values.',
  code: {
    source: `<FormContainer
  position="right"
  onSubmit={async (data) => {
    try {
      await api.save(data)
    } catch (e) {
      if (e instanceof ValidationError)
        return { status: 'error', errors: { fields: e.fields } }
      if (e instanceof DeniedError)
        return { status: 'blocked', reason: "Your account can't edit contacts." }
      if (e instanceof NetworkError)
        return { status: 'error', errors: { global: ["We couldn't reach the server."] }, retryable: true }
      throw e // shown as a generic message, never the raw text
    }
  }}
>
  {({ submitResult }) => <EmailField error={submitResult?.errors?.fields?.email} />}
</FormContainer>`,
    highlight: [8, 10, 12, 17],
  },
  more: [{ label: '§6 Exception Handling', href: `${SPEC}#exception-handling` }],
  spec: { label: '§6 Submission Contract', href: `${SPEC}#6-submission-contract` },
}
