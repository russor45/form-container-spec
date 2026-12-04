import { html } from 'lit'
import type { SlotData } from '@form-container-spec/lit'
import { FcsDemo } from '../lib/demo.ts'
import type { Lesson } from '../lib/lesson.ts'
import { SPEC } from '../lib/spec-links.ts'

class DirtyDemo extends FcsDemo {
  setup() {
    return {
      position: 'center' as const,
      formTitle: 'Your plan',
      debounceMs: 300,
      slots: {
        content: () => html`<label>Name <input name="name" value="Ada Lovelace" autocomplete="off" /></label>
          <label
            >Plan
            <select name="plan">
              <option value="basic" selected>Basic</option>
              <option value="pro">Pro</option>
              <option value="team">Team</option>
            </select></label
          >`,
        footer: ({ formId, isDirty, resetDirtyBaseline, requestClose }: SlotData) => html`<div class="footer-bar">
          <span class="dirty-pill" data-dirty=${String(isDirty)}>${isDirty ? '● Unsaved changes' : 'No changes'}</span>
          <span class="flex-1"></span>
          <button type="button" class="btn sm" @click=${resetDirtyBaseline}>Mark as saved</button>
          <button type="button" class="btn sm" @click=${() => requestClose('cancel')}>Cancel</button>
          <button type="submit" class="btn sm primary" form=${formId}>Save</button>
        </div>`,
      },
      onSubmit: () => undefined,
    }
  }
}
customElements.define('l02-dirty-demo', DirtyDemo)

export const dirty: Lesson = {
  slug: 'dirty',
  number: 2,
  title: 'Did anything actually change?',
  why: 'A boolean that flips to true on the first keystroke never flips back. Type a letter and delete it, and the form still begs you to save, so people learn to ignore the warning.',
  steps: [
    { text: 'Open the form and change the name or the plan.', done: (log) => log.some((e) => e.kind === 'dirty-change' && e.detail === 'true') },
    { text: 'Change it back to what it was: the form is clean again.', done: (log) => log.some((e) => e.kind === 'dirty-change' && e.detail === 'false') },
    { text: 'Type quickly and watch the log: one notification, not one per key.', done: (log) => log.filter((e) => e.kind === 'dirty-change').length >= 2 },
    { text: 'Edit, press "Mark as saved", then close and reopen the form.', done: (log) => log.filter((e) => e.kind === 'open-change' && e.detail === 'opened').length >= 2 },
  ],
  demo: (ctx) => html`<div class="card p-4" data-single><l02-dirty-demo .ctx=${ctx}></l02-dirty-demo></div>`,
  whatHappened:
    'isDirty compares the current values with the values captured when the form opened, so reverting an edit makes it clean again. onDirtyChange fires only when isDirty actually changes, and debounceMs (300 by default) collapses a burst of typing into one call. Every opening starts from fresh values, and resetDirtyBaseline() makes the current values the new clean state, for example after an autosave.',
  code: {
    source: `<FormContainer
  position="center"
  onSubmit={(data) => api.save(data)}
  onDirtyChange={(isDirty) => setShowBadge(isDirty)}
  debounceMs={300}
  footer={({ formId, isDirty, resetDirtyBaseline }) => (
    <>
      {isDirty && <span>Unsaved changes</span>}
      <button onClick={resetDirtyBaseline}>Mark as saved</button>
      <button type="submit" form={formId}>Save</button>
    </>
  )}
>
  <input name="name" defaultValue="Ada Lovelace" />
</FormContainer>`,
    highlight: [4, 5, 6, 9],
  },
  spec: { label: '§8 Dirty Tracking', href: `${SPEC}#dirty-tracking` },
  more: [
    { label: '§9 Debounced Notifications', href: `${SPEC}#debounced-notifications` },
    { label: '§8 Values Between Openings', href: `${SPEC}#values-between-openings` },
  ],
}
