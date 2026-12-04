import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { drawer } from '../../src/lessons/01-drawer.ts'
import { expectNoAxeViolations, fcsIn, mountLesson, openDemo, settle, typeInto, wait } from '../helpers.ts'

const choose = async (select: HTMLSelectElement, value: string) => {
  select.value = value
  select.dispatchEvent(new Event('change', { bubbles: true }))
  await wait(30)
}

describe('lesson 1: Moving a form into a drawer means rebuilding it', () => {
  it('typical: switching position remounts the form and loses the typing', async () => {
    const { root } = await mountLesson(drawer)
    const typical = await openDemo(root, 'typical')
    typeInto(typical.querySelector<HTMLInputElement>('input[name=name]')!, 'Ada')
    typical.querySelector<HTMLInputElement>('input[type=radio][value=right]')!.click()
    await settle(typical)
    expect(typical.querySelector<HTMLInputElement>('input[name=name]')!.value).toBe('')
  })

  it('FormContainer: values and dirty state survive every position', async () => {
    const { root } = await mountLesson(drawer)
    await openDemo(root, 'fcs')
    const el = fcsIn(root)
    typeInto(el.querySelector<HTMLInputElement>('input[name=name]')!, 'Ada')
    await wait(400)
    expect(el.isDirty).toBe(true)
    for (const position of ['right', 'bottom', 'inline']) {
      await choose(el.querySelector<HTMLSelectElement>('select[data-position-select]')!, position)
      await el.updateComplete
      expect(el.querySelector('[data-fcs-container]')!.getAttribute('data-position')).toBe(position)
      expect(el.querySelector<HTMLInputElement>('input[name=name]')!.value).toBe('Ada')
      expect(el.isDirty).toBe(true)
    }
  })

  it('the ✕ button closes with the close-button reason', async () => {
    const { root, host } = await mountLesson(drawer)
    await openDemo(root, 'fcs')
    const el = fcsIn(root)
    el.querySelector<HTMLButtonElement>('button[data-close]')!.click()
    await wait(30)
    expect(host.observer!.log.some((e) => e.kind === 'open-change' && e.detail === 'closed: close-button')).toBe(true)
  })

  it('below 768px a right panel follows the default mobile mapping (§5: right → bottom)', async () => {
    await page.viewport(600, 800)
    const { root } = await mountLesson(drawer)
    await openDemo(root, 'fcs')
    const el = fcsIn(root)
    await choose(el.querySelector<HTMLSelectElement>('select[data-position-select]')!, 'right')
    await el.updateComplete
    expect(el.position).toBe('right')
    expect(el.effectivePosition).toBe('bottom')
    expect(el.querySelector('dialog')!.getAttribute('data-position')).toBe('bottom')
  })

  it('has no axe violations on the open dialog', async () => {
    const { root } = await mountLesson(drawer)
    await openDemo(root, 'fcs')
    await expectNoAxeViolations(fcsIn(root).querySelector('dialog')!)
  })
})
