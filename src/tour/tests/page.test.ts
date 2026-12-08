import { html, render } from 'lit'
import { describe, expect, it } from 'vitest'
import type { FcsFormContainer } from '@form-container-spec/lit'
import { lessons } from '../src/lessons/index.ts'
import { closeComplete, expectNoAxeViolations, settle, wait } from './helpers.ts'

async function mountPage() {
  const container = document.createElement('div')
  document.body.append(container)
  render(html`<tour-shell .lessons=${lessons}></tour-shell>`, container)
  await settle(document.body)
  await wait(100)
}

describe('the whole tour', () => {
  it('has eleven lessons and a closing section', async () => {
    await mountPage()
    expect(lessons.map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(document.querySelectorAll('nav[aria-label="Lessons"] a')).toHaveLength(11)
    const closing = document.getElementById('use-it')!
    expect(closing.textContent).toContain('Use it in your framework')
    for (const name of ['lit', 'shadcn', 'shadcn-vue', 'angular']) {
      expect(closing.querySelector(`a[href$="/reference-implementations/${name}/README.md"]`), name).not.toBeNull()
    }
  })

  it('has no duplicate ids', async () => {
    await mountPage()
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id)
    const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i)
    expect(duplicates).toEqual([])
  })

  it('passes axe for the whole page', async () => {
    await mountPage()
    await expectNoAxeViolations(document.body)
  })

  it('opens and closes every demo cleanly, leaving nothing inert', async () => {
    await mountPage()
    for (const demo of document.querySelectorAll<HTMLElement>('[data-demo="fcs"]')) {
      const el = demo.querySelector<FcsFormContainer>('fcs-form-container')!
      demo.querySelector<HTMLButtonElement>('[data-open]')!.click()
      await settle(demo)
      await wait(50)
      expect(el.open, demo.localName).toBe(true)
      const closed = closeComplete(el)
      el.open = false
      await closed
      const inert = [...document.querySelectorAll('[inert]')].filter((node) => !node.closest('[data-demo]'))
      expect(inert, demo.localName).toEqual([])
      expect(el.querySelector('dialog[open]'), demo.localName).toBeNull()
    }
  })
})
