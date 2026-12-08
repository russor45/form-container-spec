/** The task both sides of lesson 10 edit, and its tag picker, which keeps its value in JavaScript. */
import { html, nothing } from 'lit'

export interface TaskValues {
  title: string
  tags: string[]
}

export const savedTask = (): TaskValues => ({ title: 'Release notes', tags: ['Docs', 'Review'] })

const SUGGESTIONS = ['docs', 'review', 'urgent']

const has = (tags: string[], tag: string): boolean => tags.some((other) => other.toLowerCase() === tag)

/** No input, no name: the tags exist only in the values passed in. */
export const tagList = (tags: string[], change: (tags: string[]) => void) => html`<div class="tag-picker">
  <ul aria-label="Tags">
    ${tags.map(
      (tag) => html`<li>
        <span>${tag}</span>
        <button type="button" aria-label="Remove ${tag}" @click=${() => change(tags.filter((other) => other !== tag))}>
          ×
        </button>
      </li>`,
    )}
    ${tags.length ? nothing : html`<li>No tags</li>`}
  </ul>
  <div class="tag-suggestions">
    ${SUGGESTIONS.map(
      (tag) => html`<button
        type="button"
        class="btn sm"
        aria-disabled=${has(tags, tag) ? 'true' : nothing}
        @click=${() => {
          if (!has(tags, tag)) change([...tags, tag])
        }}
      >
        Add ${tag}
      </button>`,
    )}
  </div>
</div>`
