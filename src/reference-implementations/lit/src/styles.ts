/**
 * Layout only. The element renders into light DOM, so rules are scoped by `data-fcs-*` attributes and
 * adopted into whichever document or shadow root the element is in.
 */
const CSS = `
fcs-form-container { display: contents; }

[data-fcs-surface] { display: contents; }

div[data-fcs-container][hidden] { display: none; }

dialog[data-fcs-container] {
  box-sizing: border-box;
  position: fixed;
  padding: 0;
  border: 1px solid GrayText;
}
dialog[data-fcs-container][open] {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
dialog[data-fcs-container]::backdrop { background: rgb(0 0 0 / 0.4); }

dialog[data-fcs-container][data-position='center'] {
  inset: 0;
  margin: auto;
  width: min(32rem, calc(100% - 2rem));
  height: fit-content;
  max-width: none;
  max-height: calc(100% - 2rem);
}
dialog[data-fcs-container][data-position='left'],
dialog[data-fcs-container][data-position='right'] {
  margin: 0;
  top: 0;
  bottom: 0;
  width: min(28rem, 90%);
  height: 100%;
  max-width: none;
  max-height: none;
}
dialog[data-fcs-container][data-position='left'] { left: 0; right: auto; }
dialog[data-fcs-container][data-position='right'] { right: 0; left: auto; }
dialog[data-fcs-container][data-position='top'],
dialog[data-fcs-container][data-position='bottom'] {
  margin: 0;
  left: 0;
  right: 0;
  width: 100%;
  height: fit-content;
  max-width: none;
  max-height: 85%;
}
dialog[data-fcs-container][data-position='top'] { top: 0; bottom: auto; }
dialog[data-fcs-container][data-position='bottom'] { bottom: 0; top: auto; }

dialog[data-fcs-container][data-state='closing'] {
  opacity: 0;
  transition: opacity 150ms ease-out;
}
@media (prefers-reduced-motion: reduce) {
  dialog[data-fcs-container][data-state='closing'] { transition: none; }
}

dialog[data-fcs-container] > [data-fcs-surface] > form {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  margin: 0;
}
[data-fcs-region='header'] { flex: none; padding: 0 1rem; }
[data-fcs-region='content'] { padding: 0.5rem 1rem; }
dialog[data-fcs-container] [data-fcs-region='content'] {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
}
[data-fcs-region='notifications'] { flex: none; padding: 0 1rem; }
dialog[data-fcs-container] [data-fcs-region='notifications'] {
  max-height: 30vh;
  overflow: auto;
}
[data-fcs-region='footer'] { flex: none; padding: 0.5rem 1rem 1rem; }
[data-fcs-default-footer] { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.5rem; }
`

let sheet: CSSStyleSheet | undefined

export function adoptStyles(root: Node): void {
  if (!(root instanceof Document || root instanceof ShadowRoot)) return
  if (!sheet) {
    sheet = new CSSStyleSheet()
    sheet.replaceSync(CSS)
  }
  if (!root.adoptedStyleSheets.includes(sheet)) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]
  }
}
