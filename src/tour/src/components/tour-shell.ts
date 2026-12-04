import { html, LitElement, nothing } from 'lit'
import { FakeServer } from '../lib/fake-server.ts'
import type { Lesson } from '../lib/lesson.ts'
import { APPENDIX_B, IMPLEMENTATIONS, SPEC } from '../lib/spec-links.ts'

const FRAMEWORKS = [
  ['lit', 'Lit', 'A custom element, <fcs-form-container>, that works in any page or framework. It runs this tour.'],
  ['shadcn', 'React (shadcn/ui)', 'A React 19 component on Radix primitives, styled with shadcn/ui.'],
  ['shadcn-vue', 'Vue (shadcn-vue)', 'A Vue 3 component on reka-ui, styled with shadcn-vue.'],
  ['angular', 'Angular', 'An Angular component whose state is exposed as signals.'],
] as const

/** The page: a top bar with progress, a sticky table of contents with scroll-spy, and the lessons. */
export class TourShell extends LitElement {
  static override properties = {
    lessons: { attribute: false },
    active: { state: true },
    progress: { state: true },
  }
  declare lessons: Lesson[]
  declare active: string | undefined
  declare progress: number
  readonly #servers = new Map<string, FakeServer>()
  #spy: IntersectionObserver | undefined
  readonly #onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    this.progress = max > 0 ? Math.min(1, window.scrollY / max) : 0
    this.#recompute()
  }

  constructor() {
    super()
    this.lessons = []
    this.progress = 0
  }

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  override connectedCallback(): void {
    super.connectedCallback()
    window.addEventListener('scroll', this.#onScroll, { passive: true })
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    window.removeEventListener('scroll', this.#onScroll)
    this.#spy?.disconnect()
  }

  #server(slug: string): FakeServer {
    let server = this.#servers.get(slug)
    if (!server) {
      server = new FakeServer()
      this.#servers.set(slug, server)
    }
    return server
  }

  protected override async firstUpdated(): Promise<void> {
    this.#spy = new IntersectionObserver(() => this.#recompute(), {
      threshold: [0, 0.25, 0.5, 0.75, 1],
    })
    for (const section of this.#sections()) this.#spy.observe(section)
    const slug = decodeURIComponent(location.hash.slice(1))
    if (slug && this.lessons.some((lesson) => lesson.slug === slug)) {
      // Lessons render their own content, so wait for them before scrolling.
      await Promise.all([...this.querySelectorAll('tour-lesson')].map((l) => (l as LitElement).updateComplete))
      document.getElementById(slug)?.scrollIntoView({ behavior: 'instant', block: 'start' })
      this.active = slug
    } else {
      this.#recompute()
    }
  }

  #sections(): HTMLElement[] {
    return this.lessons.map((lesson) => document.getElementById(lesson.slug)).filter((s) => s !== null)
  }

  /** The current lesson is the last one whose top has passed a line a third down the viewport. */
  #recompute(): void {
    const line = window.innerHeight / 3
    let current = this.lessons[0]?.slug
    for (const section of this.#sections()) {
      if (section.getBoundingClientRect().top <= line) current = section.id
    }
    this.active = current
  }

  protected override render() {
    return html`<header class="topbar">
        <a class="brand" href="#top">A Tour of FormContainer</a>
        <div class="progress" aria-hidden="true"><span style="transform: scaleX(${this.progress})"></span></div>
      </header>
      <div class="layout" id="top">
        <nav aria-label="Lessons" class="toc">
          <p class="toc-title">Lessons</p>
          <ol>
            ${this.lessons.map(
              (lesson) => html`<li>
                <a href="#${lesson.slug}" aria-current=${this.active === lesson.slug ? 'location' : nothing}
                  ><span class="toc-num">${lesson.number}</span> ${lesson.title}</a
                >
              </li>`,
            )}
          </ol>
        </nav>
        <main class="lessons">
          <div class="intro">
            <h1>A Tour of FormContainer</h1>
            <p>
              Every lesson starts with a problem you have probably shipped. Try it in a typical hand-rolled form, then
              in a real FormContainer, and watch what changes.
            </p>
          </div>
          ${this.lessons.map(
            (lesson) => html`<tour-lesson .lesson=${lesson} .server=${this.#server(lesson.slug)}></tour-lesson>`,
          )}
          <section id="use-it" aria-labelledby="use-it-title" class="lesson closing">
            <h2 id="use-it-title" class="lesson-title">Use it in your framework</h2>
            <p class="lesson-why">
              Everything above is one contract, not one library. Each reference implementation states in its
              CONFORMANCE.md how it meets the specification, so the lessons carry over to the framework you use.
            </p>
            <ul class="framework-list">
              ${FRAMEWORKS.map(
                ([dir, name, sentence]) => html`<li class="card">
                  <a href="${IMPLEMENTATIONS}/${dir}/README.md" target="_blank" rel="noopener">${name}</a>
                  <p>${sentence}</p>
                </li>`,
              )}
            </ul>
            <p>
              <a href=${SPEC} target="_blank" rel="noopener">Read the specification</a> ·
              <a href=${APPENDIX_B} target="_blank" rel="noopener">Appendix B: the same forms in several frameworks</a>
            </p>
          </section>
        </main>
      </div>`
  }
}
