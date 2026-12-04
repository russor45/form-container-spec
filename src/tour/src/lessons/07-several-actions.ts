import { html } from 'lit'
import type { SlotData } from '@form-container-spec/lit'
import { FcsDemo } from '../lib/demo.ts'
import type { Lesson } from '../lib/lesson.ts'
import { SPEC } from '../lib/spec-links.ts'

const TAGS = ['news', 'release', 'howto']
const REVIEWERS = ['Ada', 'Grace', 'Linus']

class SeveralActionsDemo extends FcsDemo {
  setup() {
    const el = this.fcs
    return {
      position: 'right' as const,
      nativeValidation: true,
      slots: {
        header: ({ titleId }: SlotData) => html`<div class="flex items-center gap-3">
          <h2 id=${titleId} class="flex-1">Edit post</h2>
          <label class="header-select">
            <input
              type="checkbox"
              role="switch"
              data-native-validation
              .checked=${el.nativeValidation !== false}
              @change=${(e: Event) => {
                el.nativeValidation = (e.target as HTMLInputElement).checked
                el.requestUpdate()
              }}
            />
            Native validation
          </label>
        </div>`,
        content: () => html`<label>Title <input name="title" autocomplete="off" /></label>
          <fieldset class="field-group">
            <legend>Tags</legend>
            ${TAGS.map((tag) => html`<label class="inline-label"><input type="checkbox" name="tags" value=${tag} /> ${tag}</label>`)}
          </fieldset>
          <label
            >Reviewers
            <select name="reviewers" multiple size="3">
              ${REVIEWERS.map((r) => html`<option value=${r.toLowerCase()}>${r}</option>`)}
            </select></label
          >
          <label>Attachment <input type="file" name="attachment" /></label>
          <label>Summary (required) <textarea name="summary" rows="3" required></textarea></label>`,
        // The safe action first: Enter in a field activates the first submit button.
        footer: ({ isSubmitting, requestClose }: SlotData) => html`<div class="footer-bar">
          <button type="button" class="btn sm" @click=${() => requestClose('cancel')}>Cancel</button>
          <span class="flex-1"></span>
          <button type="submit" class="btn sm" name="intent" value="draft" ?disabled=${isSubmitting}>Save draft</button>
          <button type="submit" class="btn sm primary" name="intent" value="publish" ?disabled=${isSubmitting}>Publish</button>
        </div>`,
      },
      onSubmit: () => undefined,
    }
  }
}
customElements.define('l07-several-actions-demo', SeveralActionsDemo)

export const severalActions: Lesson = {
  slug: 'several-actions',
  number: 7,
  title: 'One form, several actions',
  why: '"Save draft" and "Publish" usually become two handlers, two loading flags and a hidden field. Checkboxes, multi-selects and files each need their own glue code to come out right.',
  steps: [
    { text: 'Open the form and press Publish with an empty summary: the browser stops it.' },
    { text: 'Fill the summary, tick two tags, pick two reviewers, and press Publish.', done: (log) => log.some((e) => e.kind === 'submit' && e.detail.endsWith('via publish')) },
    { text: 'Turn native validation off and submit with an empty summary.', done: (log) => log.some((e) => e.kind === 'submit' && e.detail.includes('"summary":""')) },
  ],
  demo: (ctx) => html`<div class="card p-4" data-single><l07-several-actions-demo .ctx=${ctx}></l07-several-actions-demo></div>`,
  whatHappened:
    'onSubmit receives plain data: a field with several values (checkboxes with one name, a multiple select) arrives as an array, and a file input as a File. The second argument says which button submitted, through submitter.value, so one handler serves both actions. Native constraint validation runs first unless you turn it off to validate in script.',
  code: {
    source: `<FormContainer
  position="right"
  onSubmit={(data, { submitter }) =>
    submitter?.value === 'publish' ? publish(data) : saveDraft(data)}
  // data: { title: 'Hello', tags: ['news', 'release'], reviewers: ['ada', 'grace'],
  //         attachment: File, summary: '…' }
  footer={() => (
    <>
      <button type="submit" name="intent" value="draft">Save draft</button>
      <button type="submit" name="intent" value="publish">Publish</button>
    </>
  )}
>
  <textarea name="summary" required />
</FormContainer>`,
    highlight: [3, 4, 9, 10],
  },
  spec: { label: '§6 Submit Data', href: `${SPEC}#submit-data` },
  more: [
    { label: '§6 Submit Details', href: `${SPEC}#submit-details` },
    { label: '§8 Native Submission', href: `${SPEC}#native-submission` },
  ],
}
