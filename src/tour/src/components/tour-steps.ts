import { html, LitElement, type PropertyValues } from 'lit'
import type { Step } from '../lib/lesson.ts'
import type { Observer } from '../lib/observe.ts'

/** Numbered "Try it" steps that tick themselves off as the visitor does them. */
export class TourSteps extends LitElement {
  static override properties = { steps: { attribute: false }, observer: { attribute: false } }
  declare steps: Step[]
  declare observer: Observer | undefined
  readonly #done = new Set<number>()
  readonly #onUpdate = () => this.requestUpdate()

  constructor() {
    super()
    this.steps = []
  }

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('observer')) {
      const previous = changed.get('observer') as Observer | undefined
      previous?.removeEventListener('update', this.#onUpdate)
      this.observer?.addEventListener('update', this.#onUpdate)
    }
    const observer = this.observer
    if (!observer) return
    const snap = observer.snapshot()
    this.steps.forEach((step, index) => {
      if (step.done?.(observer.log, snap)) this.#done.add(index)
    })
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.observer?.removeEventListener('update', this.#onUpdate)
  }

  protected override render() {
    return html`<ol class="steps">
      ${this.steps.map((step, index) => {
        const done = this.#done.has(index)
        return html`<li ?data-done=${done}>
          <span class="step-mark" aria-hidden="true">${done ? '✓' : index + 1}</span>
          <span>${step.text}</span>
          ${done ? html`<span class="sr-only-text">(done)</span>` : ''}
        </li>`
      })}
    </ol>`
  }
}
