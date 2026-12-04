import { html, nothing } from 'lit'
import type { FooterPlacement, SlotData } from '@form-container-spec/lit'
import { FcsDemo } from '../lib/demo.ts'
import type { Lesson } from '../lib/lesson.ts'
import { SPEC } from '../lib/spec-links.ts'

const ITEMS = Array.from({ length: 40 }, (_, i) => ({
  n: i + 1,
  what: ['Consulting hours', 'Design review', 'Hosting', 'Support plan'][i % 4]!,
  amount: 80 + ((i * 37) % 220),
}))

class YourLookDemo extends FcsDemo {
  placement: FooterPlacement = 'insideForm'

  protected override beforeOpen(): void {
    this.fcs.footerPlacement = this.placement
  }

  setup() {
    const el = this.fcs
    return {
      position: 'center' as const,
      submitLabel: 'Create invoice',
      cancelLabel: 'Not now',
      slots: {
        header: ({ titleId, requestClose }: SlotData) => html`<div class="brand-header">
          <span class="brand-mark" aria-hidden="true">◆</span>
          <div class="flex-1">
            <h2 id=${titleId}>New invoice</h2>
            <p class="brand-sub">Acme Billing · Draft #2041</p>
          </div>
          <button type="button" class="icon-btn" data-close aria-label="Close" @click=${() => requestClose('cancel')}>✕</button>
        </div>`,
        content: () => html`<label>Customer <input name="customer" value="Initech" autocomplete="off" /></label>
          <ul class="line-items" aria-label="Line items">
            ${ITEMS.map(
              (item) => html`<li data-line-item>
                <span class="text-muted">${item.n}.</span> <span class="flex-1">${item.what}</span>
                <span>€${item.amount}</span>
              </li>`,
            )}
          </ul>`,
        notifications: ({ submitResult }: SlotData) =>
          submitResult?.status === 'error'
            ? html`<p class="brand-alert">${submitResult.errors.global?.join(' ') ?? 'Something went wrong.'}</p>`
            : nothing,
        footer: ({ formId, requestClose, isSubmitting }: SlotData) => html`<div class="footer-bar brand-footer">
          <span class="text-muted text-sm">Total €${ITEMS.reduce((sum, i) => sum + i.amount, 0)}</span>
          <span class="flex-1"></span>
          <button type="button" class="btn sm" @click=${() => requestClose('cancel')}>${el.cancelLabel}</button>
          <button type="submit" class="btn sm primary" form=${formId} ?disabled=${isSubmitting}>${el.submitLabel}</button>
        </div>`,
      },
      onSubmit: () => new Promise<void>((resolve) => setTimeout(resolve, 600)),
    }
  }

  protected override renderControls() {
    const option = (value: FooterPlacement) => html`<label
      ><input
        type="radio"
        name="your-look-placement"
        value=${value}
        .checked=${this.placement === value}
        @change=${() => {
          this.placement = value
          this.requestUpdate()
        }}
      />${value}</label
    >`
    return html`<div class="seg" role="radiogroup" aria-label="footerPlacement">${option('insideForm')} ${option('outsideForm')}</div>`
  }
}
customElements.define('l08-your-look-demo', YourLookDemo)

export const yourLook: Lesson = {
  slug: 'your-look',
  number: 8,
  title: 'It has to look like our app',
  why: 'Form components come with their own header, buttons and spacing, and fighting them costs more than the component saved. Long forms push the Save button off the screen.',
  steps: [
    { text: 'Pick a footer placement and open the invoice.', done: (log) => log.some((e) => e.kind === 'open-change' && e.detail === 'opened') },
    { text: 'Scroll the 40 line items: the footer stays put.' },
    { text: 'Press "Create invoice", or close it with the ✕ in the header.', done: (log) => log.some((e) => e.kind === 'submit' || e.detail === 'closed: cancel') },
  ],
  demo: (ctx) => html`<div class="card p-4" data-single><l08-your-look-demo .ctx=${ctx}></l08-your-look-demo></div>`,
  whatHappened:
    'Header, content, footer and notifications are slots: you render them, and each gets formId, titleId, the state and the actions (requestClose, resetDirtyBaseline, retry, restart). Keep the defaults and change only the labels with submitLabel and cancelLabel, or replace any region. With footerPlacement="outsideForm" the footer sits outside the form, so it never scrolls away; its submit button joins the form with form={formId}.',
  code: {
    source: `<FormContainer
  position="center"
  footerPlacement="outsideForm"
  header={({ titleId, requestClose }) => (
    <BrandHeader titleId={titleId} onClose={() => requestClose('cancel')} />
  )}
  footer={({ formId, isSubmitting }) => (
    <Button type="submit" form={formId} disabled={isSubmitting}>Create invoice</Button>
  )}
  notifications={({ submitResult }) => <BrandAlert result={submitResult} />}
>
  <LineItems />
</FormContainer>`,
    highlight: [3, 4, 7, 8, 10],
  },
  spec: { label: '§11 Slots', href: `${SPEC}#11-slots` },
  more: [{ label: '§8.1 Footer Region', href: `${SPEC}#footer-region` }],
}
