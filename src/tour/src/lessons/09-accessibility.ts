import { html } from 'lit'
import type { SlotData, SubmitData } from '@form-container-spec/lit'
import { FcsDemo } from '../lib/demo.ts'
import type { Lesson } from '../lib/lesson.ts'
import { SPEC } from '../lib/spec-links.ts'

class AccessibilityDemo extends FcsDemo {
  #announced = ''
  #watcher: MutationObserver | undefined

  override connectedCallback(): void {
    super.connectedCallback()
    this.#watcher ??= new MutationObserver(() => {
      const text = this.fcs.querySelector('[data-fcs-region="notifications"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
      if (text && text !== this.#announced) {
        this.#announced = text
        this.requestUpdate()
      }
    })
    this.#watcher.observe(this.fcs, { subtree: true, childList: true, characterData: true })
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#watcher?.disconnect()
    this.#watcher = undefined
  }

  setup() {
    return {
      position: 'left' as const,
      formTitle: 'Profile',
      slots: {
        content: ({ formId }: SlotData) => html`<label>Display name <input name="displayName" autocomplete="off" /></label>
          <label>Bio <textarea name="bio" rows="3"></textarea></label>
          <p>
            <button type="button" class="btn sm" popovertarget="${formId}-help">Help</button>
          </p>
          <div id="${formId}-help" popover class="help-popover">
            <p>Your display name is shown on comments.</p>
            <a href="#accessibility">Read the naming rules</a>
          </div>`,
      },
      onSubmit: (data: SubmitData) =>
        String(data['displayName'] ?? '').trim()
          ? undefined
          : { status: 'error' as const, errors: { global: ['Please add a display name.'] } },
    }
  }

  protected override renderAfter() {
    return html`<div class="announced">
      <span class="text-xs font-semibold uppercase tracking-wider text-muted">What was announced</span>
      <p data-announced>${this.#announced || 'Nothing yet. Press Save with an empty display name.'}</p>
    </div>`
  }
}
customElements.define('l09-accessibility-demo', AccessibilityDemo)

export const accessibility: Lesson = {
  slug: 'accessibility',
  number: 9,
  title: "Accessibility you didn't have to write",
  why: 'Focus that stays behind the dialog, Tab that wanders onto the page, Escape that closes the form instead of the menu inside it, errors no screen reader hears: each is a small bug, and every form has to fix all of them.',
  steps: [
    { text: 'Use only the keyboard: Tab to "Open the form" and press Enter.', done: (log) => log.some((e) => e.kind === 'open-change' && e.detail === 'opened') },
    { text: 'Press Tab again and again: focus stays inside the panel.' },
    { text: 'Open Help, press Escape (only the popover closes), then Escape again.', done: (log) => log.some((e) => e.detail === 'closed: escape') },
    { text: 'Open again and press Save with an empty display name.', done: (log) => log.some((e) => e.kind === 'result' && e.detail === 'error') },
  ],
  demo: (ctx) => html`<div class="card p-4" data-single><l09-accessibility-demo .ctx=${ctx}></l09-accessibility-demo></div>`,
  whatHappened:
    'Opening moves focus to the first field; Tab and Shift+Tab are trapped in a modal container; closing returns focus to whatever opened it. Escape that belongs to something inside (an open popover, an IME composition) is left alone. The container is a dialog named by its title, and messages go to a live region, so they are announced without moving focus.',
  code: {
    source: `<FormContainer
  position="left"
  title="Profile"           // names the dialog (aria-labelledby)
  open={open}
  onOpenChange={setOpen}
  onSubmit={(data) => data.displayName
    ? api.save(data)
    : { status: 'error', errors: { global: ['Please add a display name.'] } }}
>
  <input name="displayName" />
  <button popovertarget="help">Help</button>
  <div id="help" popover>…</div>
</FormContainer>
// Focus, the Tab trap, Escape and the live region: nothing to write.`,
    highlight: [3, 8],
  },
  spec: { label: '§8.1 Accessibility', href: `${SPEC}#accessibility` },
  more: [{ label: '§8 Escape Key', href: `${SPEC}#escape-key` }],
}
