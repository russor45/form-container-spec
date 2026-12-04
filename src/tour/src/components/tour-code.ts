import { html, LitElement, type PropertyValues } from 'lit'
import { unsafeHTML } from 'lit/directives/unsafe-html.js'
import type { HighlighterCore } from 'shiki/core'

let highlighter: Promise<HighlighterCore> | undefined

/** Shiki, fine-grained: the tsx grammar, a light/dark theme pair and the JavaScript regex engine. */
function loadHighlighter(): Promise<HighlighterCore> {
  highlighter ??= (async () => {
    const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
    ])
    return createHighlighterCore({
      themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
      langs: [import('shiki/langs/tsx.mjs')],
      engine: createJavaScriptRegexEngine(),
    })
  })()
  return highlighter
}

/** An illustrative code panel; the lines in `highlight` (1-based) carry the `.hl` class. */
export class TourCode extends LitElement {
  static override properties = {
    source: { attribute: false },
    highlight: { attribute: false },
    html: { state: true },
  }

  declare source: string
  declare highlight: number[]
  declare html: string | undefined
  /** Settles once the highlighted version has rendered. */
  ready: Promise<void> = Promise.resolve()

  constructor() {
    super()
    this.source = ''
    this.highlight = []
  }

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('source') || changed.has('highlight')) {
      this.html = undefined
      const source = this.source
      const highlight = this.highlight
      this.ready = loadHighlighter()
        .then((hl) => {
          if (source !== this.source) return
          this.html = hl.codeToHtml(source, {
            lang: 'tsx',
            themes: { light: 'github-light', dark: 'github-dark' },
            defaultColor: 'light-dark()',
            transformers: [
              {
                line(node, line) {
                  if (highlight.includes(line)) this.addClassToHast(node, 'hl')
                },
              },
            ],
          })
        })
        .then(() => this.updateComplete)
        .then(() => undefined)
    }
  }

  protected override render() {
    if (this.html) return html`<div class="code-panel">${unsafeHTML(this.html)}</div>`
    const lines = this.source.split('\n')
    return html`<div class="code-panel">
      <pre class="code"><code>${lines.map(
        (line, i) => html`<span class="line ${this.highlight.includes(i + 1) ? 'hl' : ''}">${line}</span>${i < lines.length - 1 ? '\n' : ''}`,
      )}</code></pre>
    </div>`
  }
}
