import { html, LitElement, nothing } from 'lit'
import { FakeServer } from '../lib/fake-server.ts'
import type { DemoContext, Lesson } from '../lib/lesson.ts'
import type { Observer } from '../lib/observe.ts'

const STARTS: ReadonlySet<string> = new Set(['submit', 'open-change', 'dirty-change'])

/** One lesson, in the shared template: problem, why, steps, demo, what happened, inspector, code, spec. */
export class TourLesson extends LitElement {
  static override properties = {
    lesson: { attribute: false },
    server: { attribute: false },
    observer: { state: true },
  }
  declare lesson: Lesson
  declare server: FakeServer
  declare observer: Observer | undefined
  #ctx: DemoContext | undefined
  readonly #onUpdate = () => this.requestUpdate()

  constructor() {
    super()
    this.server = new FakeServer()
  }

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  get #context(): DemoContext {
    this.#ctx ??= {
      server: this.server,
      setObserver: (observer) => {
        // Called while the demo renders, so the lesson updates afterwards.
        queueMicrotask(() => {
          this.observer?.removeEventListener('update', this.#onUpdate)
          this.observer = observer
          observer.addEventListener('update', this.#onUpdate)
        })
      },
    }
    return this.#ctx
  }

  protected override render() {
    const { lesson } = this
    if (!lesson) return nothing
    const slug = lesson.slug
    const started = this.observer?.log.some((entry) => STARTS.has(entry.kind)) ?? false
    return html`<section id=${slug} aria-labelledby="${slug}-title" class="lesson">
      <h2 id="${slug}-title" class="lesson-title">
        <span class="lesson-number">${lesson.number}.</span> ${lesson.title}
      </h2>
      <p class="lesson-why">${lesson.why}</p>
      ${lesson.bare
        ? nothing
        : html`<h3 class="lesson-label">Try it</h3>
            <tour-steps .steps=${lesson.steps} .observer=${this.observer}></tour-steps>`}
      <div class="lesson-demo">${lesson.demo(this.#context)}</div>
      ${lesson.bare
        ? nothing
        : html`<div class="what-happened" role="status" data-what-happened ?hidden=${!started}>
            <strong>What happened</strong>
            <p>${lesson.whatHappened}</p>
          </div>`}
      <tour-inspector .observer=${this.observer} .extra=${lesson.settings ?? []}></tour-inspector>
      <details class="code-details">
        <summary>How you turn it on</summary>
        <tour-code .source=${lesson.code.source} .highlight=${lesson.code.highlight}></tour-code>
      </details>
      <p class="lesson-spec">
        <a data-spec href=${lesson.spec.href} target="_blank" rel="noopener">Read it in the spec: ${lesson.spec.label}</a>
        ${(lesson.more ?? []).map(
          (link) => html`<span class="text-muted"> · </span><a href=${link.href} target="_blank" rel="noopener">${link.label}</a>`,
        )}
      </p>
    </section>`
  }
}
