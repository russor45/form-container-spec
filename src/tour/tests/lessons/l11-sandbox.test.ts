import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { sandbox } from '../../src/lessons/11-sandbox.ts'
import { demoRoot, expectNoAxeViolations, fcsIn, mountLesson, openDemo, typeInto, wait } from '../helpers.ts'

describe('lesson 11: Sandbox', () => {
  it('reads its controls on Open: bottom + prevent close keeps a dirty form open on Escape', async () => {
    const { root } = await mountLesson(sandbox)
    const demo = demoRoot(root, 'fcs')
    const position = demo.querySelector<HTMLSelectElement>('select[data-control="position"]')!
    position.value = 'bottom'
    position.dispatchEvent(new Event('change', { bubbles: true }))
    demo.querySelector<HTMLInputElement>('input[data-control="preventCloseWhenDirty"]')!.click()
    await openDemo(root, 'fcs')
    const el = fcsIn(root)
    expect(demo.querySelector('fieldset[data-controls]')!.hasAttribute('disabled')).toBe(true)
    const name = el.querySelector<HTMLInputElement>('input[name=name]')!
    name.focus()
    typeInto(name, 'Grace')
    await userEvent.keyboard('{Escape}')
    await wait(50)
    const dialog = el.querySelector('dialog')!
    expect(dialog.open).toBe(true)
    expect(dialog.getAttribute('data-position')).toBe('bottom')
    await expectNoAxeViolations(dialog)
  })
})
