import { html } from 'lit'
import { createdCounter, FcsDemo } from '../lib/demo.ts'
import type { Lesson } from '../lib/lesson.ts'
import { SPEC } from '../lib/spec-links.ts'
import '../naive/typical-double-submit.ts'

class DoubleSubmitDemo extends FcsDemo {
  override connectedCallback(): void {
    this.ctx.server.latencyMs = 1500
    this.ctx.server.addEventListener('change', () => this.requestUpdate())
    super.connectedCallback()
  }

  setup() {
    const server = this.ctx.server
    return {
      position: 'center' as const,
      formTitle: 'New contact',
      slots: { content: () => html`<label>Name <input name="name" autocomplete="off" /></label>` },
      onSubmit: (data: Record<string, unknown>) => server.save(data).then(() => undefined),
    }
  }

  protected override renderAfter() {
    return createdCounter(this.ctx.server.created)
  }
}
customElements.define('l03-double-submit-demo', DoubleSubmitDemo)

export const doubleSubmit: Lesson = {
  slug: 'double-submit',
  number: 3,
  title: 'They clicked Save twice',
  why: 'The request takes a second, nothing seems to happen, so people click again. Now there are two invoices, two orders, two support tickets, and somebody has to clean up.',
  steps: [
    { text: 'Open each form and type a name.', done: (log) => log.some((e) => e.kind === 'open-change' && e.detail === 'opened') },
    { text: 'Click Save twice, quickly, on both sides.', done: (log) => log.some((e) => e.kind === 'submit') },
    { text: 'Wait for the request, then compare the "Records created" counters.', done: (log) => log.some((e) => e.kind === 'result') },
  ],
  demo: (ctx) => html`<tour-compare
    .typical=${html`<typical-double-submit></typical-double-submit>`}
    .fcs=${html`<l03-double-submit-demo .ctx=${ctx}></l03-double-submit-demo>`}
  ></tour-compare>`,
  whatHappened:
    'While onSubmit is pending, FormContainer is "submitting": it ignores further submits, makes the fields inert so nothing changes under the request, and keeps focus inside the form. You wrote no isSaving flag and no disabled button: one click, one record.',
  code: {
    source: `<FormContainer
  position="center"
  title="New contact"
  open={open}
  onOpenChange={setOpen}
  onSubmit={(data) => api.save(data)}
>
  {/* That's all. No isSaving state, no disabled={...}, no guard. */}
  <label>Name <input name="name" /></label>
</FormContainer>`,
    highlight: [6],
  },
  spec: { label: '§8 Submission Tracking', href: `${SPEC}#submission-tracking` },
}
