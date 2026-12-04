import { html } from 'lit'
import { expect, it } from 'vitest'
import { FcsFormContainer } from '@form-container-spec/lit'

it('opens the real Lit element with a single copy of Lit', async () => {
  const el = document.createElement('fcs-form-container')
  el.formTitle = 'Smoke'
  el.slots = { content: () => html`<label>X <input name="x" /></label>` }
  el.onSubmit = () => undefined
  el.onOpenChange = (open) => {
    el.open = open
  }
  document.body.append(el)
  el.open = true
  await el.updateComplete
  expect(el.querySelector('dialog[data-fcs-container][open]')).not.toBeNull()
  expect(customElements.get('fcs-form-container')).toBe(FcsFormContainer)
  expect((globalThis as any).litElementVersions.length).toBe(1)
  el.remove()
})
