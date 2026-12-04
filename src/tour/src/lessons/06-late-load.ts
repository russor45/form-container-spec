import { html } from 'lit'
import type { SlotData, SubmitData, SubmitResult } from '@form-container-spec/lit'
import { createdCounter, FcsDemo } from '../lib/demo.ts'
import type { PersonRecord } from '../lib/fake-server.ts'
import type { Lesson } from '../lib/lesson.ts'
import { APPENDIX_D, SPEC } from '../lib/spec-links.ts'
import '../naive/typical-late-load.ts'

const RECORDS = [
  ['ada', 'Ada'],
  ['grace', 'Grace'],
  ['linus', 'Linus'],
] as const

/** Appendix D, "Loading Values After Opening", step by step. */
class LateLoadDemo extends FcsDemo {
  recordId = 'ada'
  #item: PersonRecord | null = null
  #loadFailed = false
  #load = 0

  override connectedCallback(): void {
    this.ctx.server.latencyMs = 800
    this.ctx.server.addEventListener('change', () => this.requestUpdate())
    super.connectedCallback()
  }

  get #loaded(): boolean {
    return this.#item?.id === this.recordId
  }

  /** 1 and 3: clear the record, load it, and ignore an answer that has been superseded. */
  #fetch(): void {
    const load = ++this.#load
    const id = this.recordId
    this.#item = null
    this.#loadFailed = false
    this.refresh()
    this.ctx.server.load(id).then(
      (record) => {
        if (load !== this.#load) return
        this.#item = record
        this.refresh()
        // 4: apply the values, then reset the baseline (it waits for the render).
        this.fcs.resetDirtyBaseline()
      },
      () => {
        if (load !== this.#load) return
        this.#loadFailed = true
        this.refresh()
      },
    )
  }

  #switch(id: string): void {
    this.recordId = id
    this.fcs.formKey = id
    this.#fetch()
  }

  protected override beforeOpen(): void {
    this.fcs.formKey = this.recordId
    this.#fetch()
  }

  setup() {
    return {
      position: 'right' as const,
      slots: {
        header: ({ titleId }: SlotData) => html`<div class="flex items-center gap-3">
          <h2 id=${titleId} class="flex-1">Edit contact</h2>
          <label class="header-select">
            Record
            <select data-record @change=${(e: Event) => this.#switch((e.target as HTMLSelectElement).value)}>
              ${RECORDS.map(([id, label]) => html`<option value=${id} ?selected=${this.recordId === id}>${label}</option>`)}
            </select>
          </label>
        </div>`,
        // 2: no fields until the values have arrived.
        content: () => {
          if (this.#loadFailed) return html`<p role="alert">The contact could not be loaded.</p>`
          if (!this.#loaded) return html`<p class="loading">Loading…</p>`
          const item = this.#item!
          return html`<label>Name <input name="name" autocomplete="off" value=${item.name} /></label>
            <label>Email <input name="email" type="email" autocomplete="off" value=${item.email} /></label>`
        },
        footer: ({ formId, isSubmitting, restart }: SlotData) => html`<div class="footer-bar">
          <button type="button" class="btn sm" @click=${restart}>Start over</button>
          <span class="flex-1"></span>
          <button type="submit" class="btn sm primary" form=${formId} ?disabled=${!this.#loaded || isSubmitting}>Save</button>
        </div>`,
      },
      onSubmit: async (data: SubmitData): Promise<SubmitResult | void> => {
        // 2: until the record arrives, the item can still be the previous one.
        if (!this.#loaded) return { status: 'blocked', reason: 'The contact has not loaded yet.' }
        await this.ctx.server.save(data)
      },
      onCloseComplete: () => {
        this.#load++ // an answer arriving after closing is superseded too
      },
    }
  }

  protected override renderAfter() {
    return createdCounter(this.ctx.server.created, 'Records saved')
  }
}
customElements.define('l06-late-load-demo', LateLoadDemo)

export const lateLoad: Lesson = {
  slug: 'late-load',
  number: 6,
  title: 'The record loads after the form opens',
  why: 'An edit form opens at once and its values arrive a moment later. Many forms then say "unsaved changes" before anyone typed, or let people save blank fields over a real record.',
  steps: [
    { text: 'Open both forms and watch the indicator once the values arrive.', done: (log) => log.some((e) => e.kind === 'open-change' && e.detail === 'opened') },
    { text: 'Edit the name in FormContainer, then switch the record to Grace.', done: (log) => log.some((e) => e.kind === 'dirty-change' && e.detail === 'true') },
    { text: 'Edit again and press "Start over".', done: (log) => log.filter((e) => e.kind === 'dirty-change').length >= 3 },
  ],
  demo: (ctx) => html`<tour-compare
    .typical=${html`<typical-late-load></typical-late-load>`}
    .fcs=${html`<l06-late-load-demo .ctx=${ctx}></l06-late-load-demo>`}
  ></tour-compare>`,
  whatHappened:
    'The record id is the formKey: changing it while open starts the container over, with no stale values or dirty state. Until the values arrive there are no fields, Save is disabled, and onSubmit returns blocked. Once they are applied, resetDirtyBaseline() makes them the clean state, so isDirty is false until someone really edits. restart() discards edits on demand.',
  code: {
    source: `<FormContainer
  ref={containerRef}
  position="right"
  formKey={itemId}                       // a new record starts the container over
  open={open}
  onOpenChange={onOpenChange}
  onSubmit={(data) =>
    item?.id !== itemId
      ? { status: 'blocked', reason: 'The item has not loaded yet.' }
      : saveItem(itemId, data)}
>
  {item?.id === itemId
    ? <input name="name" defaultValue={item.name} />
    : <p>Loading…</p>}
</FormContainer>

// after the load resolves:
setItem(loaded)
containerRef.current?.resetDirtyBaseline()`,
    highlight: [4, 9, 19],
  },
  more: [{ label: '§8 Dirty Tracking', href: `${SPEC}#dirty-tracking` }],
  spec: { label: 'Appendix D, Loading Values After Opening', href: `${APPENDIX_D}#loading-values-after-opening` },
}
