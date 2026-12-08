import { html } from 'lit'
import type { SlotData, SubmitData } from '@form-container-spec/lit'
import { FcsDemo } from '../lib/demo.ts'
import type { Lesson } from '../lib/lesson.ts'
import type { LogEntry } from '../lib/observe.ts'
import { SPEC } from '../lib/spec-links.ts'
import { savedTask, tagList, type TaskValues } from '../lib/tag-list.ts'
import '../naive/typical-held-values.ts'

const normalized = (tags: string[]): string => JSON.stringify(tags.map((tag) => tag.toLowerCase()).sort())

/** The same title, and the same tags whatever their order and case. */
const sameTask = (baseline: SubmitData, current: SubmitData): boolean =>
  baseline['title'] === current['title'] &&
  normalized(baseline['tags'] as string[]) === normalized(current['tags'] as string[])

class ValuesElsewhereDemo extends FcsDemo {
  #values: TaskValues = savedTask()

  /** A change made by code: keep it, tell the container, and render it. */
  #change(values: TaskValues): void {
    this.#values = values
    this.fcs.notifyValueChange()
    this.refresh()
  }

  setup() {
    const el = this.fcs
    return {
      position: 'center' as const,
      formTitle: 'Edit task',
      preventCloseWhenDirty: true,
      getValues: () => ({ ...this.#values }),
      valuesEqual: sameTask,
      slots: {
        content: () => html`<label
            >Title
            <input
              autocomplete="off"
              .value=${this.#values.title}
              @input=${(event: Event) => this.#change({ ...this.#values, title: (event.target as HTMLInputElement).value })}
          /></label>
          ${tagList(this.#values.tags, (tags) => this.#change({ ...this.#values, tags }))}`,
        footer: ({ formId, requestClose }: SlotData) => html`<div class="footer-bar">
          <button type="button" class="btn sm" @click=${() => (el.open = false)}>Discard changes</button>
          <span class="flex-1"></span>
          <button type="button" class="btn sm" @click=${() => requestClose('cancel')}>Cancel</button>
          <button type="submit" class="btn sm primary" form=${formId}>Save</button>
        </div>`,
      },
      onSubmit: () => undefined,
    }
  }

  protected override beforeOpen(): void {
    // The values are the demo's own, so it resets them before an opening (spec §8).
    this.#values = savedTask()
    this.refresh()
  }
}
customElements.define('l10-values-demo', ValuesElsewhereDemo)

const dirtyChanges = (log: readonly LogEntry[], value: 'true' | 'false'): number =>
  log.filter((entry) => entry.kind === 'dirty-change' && entry.detail === value).length

export const valuesElsewhere: Lesson = {
  slug: 'values-elsewhere',
  number: 10,
  title: "The values aren't in the form",
  why: 'A tag picker, a map, a rich editor: many controls keep their value in script. A guard that reads the page sees nothing change, and the work is gone on Escape.',
  steps: [
    { text: 'In both forms, add the tag "urgent", then press Escape.', done: (log) => dirtyChanges(log, 'true') >= 1 },
    { text: 'In FormContainer, remove "urgent" again: nothing is unsaved.', done: (log) => dirtyChanges(log, 'false') >= 1 },
    {
      text: 'Remove "Docs", then add "docs". Another order and case, but still no change.',
      done: (log) => dirtyChanges(log, 'false') >= 2,
    },
  ],
  demo: (ctx) => html`<tour-compare
    .typical=${html`<typical-held-values></typical-held-values>`}
    .fcs=${html`<l10-values-demo .ctx=${ctx}></l10-values-demo>`}
  ></tour-compare>`,
  whatHappened:
    'getValues tells the container where the values are, so they are what it submits and what it compares; the tags need no hidden inputs. notifyValueChange reports a change made by code. The container still owns the baseline, the debounce and the guard. And valuesEqual lets you say what counts as a change, here ignoring the order and case of the tags.',
  code: {
    source: `<FormContainer
  ref={container}
  preventCloseWhenDirty
  getValues={() => task}                      // the values live here, not in the form
  valuesEqual={(saved, now) =>                // order and case of tags don't count
    saved.title === now.title && sameTags(saved.tags, now.tags)}
  onSubmit={(data) => api.save(data)}         // data is what getValues returned
>
  <TagPicker
    value={task.tags}
    onChange={(tags) => {
      task.tags = tags
      container.current.notifyValueChange()   // changed by code: say so
    }}
  />
</FormContainer>`,
    highlight: [4, 5, 6, 13],
  },
  spec: { label: '§6 Custom Form Values', href: `${SPEC}#custom-form-values` },
  more: [{ label: '§8 Dirty Tracking', href: `${SPEC}#dirty-tracking` }],
}
