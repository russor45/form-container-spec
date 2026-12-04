import { describe, expect, it } from 'vitest'
import { doubleSubmit } from '../../src/lessons/03-double-submit.ts'
import { byText, expectNoAxeViolations, fcsIn, mountLesson, openDemo, settle, typeInto, wait } from '../helpers.ts'

describe('lesson 3: They clicked Save twice', () => {
  it('the typical form creates two records; FormContainer creates one, locked and focused while saving', async () => {
    const { root } = await mountLesson(doubleSubmit)
    expect(root.id).toBe('double-submit')

    const typical = await openDemo(root, 'typical')
    typeInto(typical.querySelector<HTMLInputElement>('input[name=name]')!, 'Ada')
    const typicalSave = byText(typical, 'button', 'Save')
    typicalSave.click()
    await wait(20)
    typicalSave.click()

    const fcsDemo = await openDemo(root, 'fcs')
    const el = fcsIn(root)
    typeInto(el.querySelector<HTMLInputElement>('input[name=name]')!, 'Ada')
    const fcsSave = byText(el, 'button', 'Save')
    fcsSave.focus()
    fcsSave.click()
    await wait(20)
    fcsSave.click()
    await settle(fcsDemo)

    expect(el.isSubmitting).toBe(true)
    expect(el.querySelector('[data-fcs-region="content"]')!.hasAttribute('inert')).toBe(true)
    expect(el.querySelector('dialog')!.contains(document.activeElement)).toBe(true)

    await wait(2000)
    await settle(root)
    expect(typical.querySelector('[data-created]')!.textContent).toBe('2')
    expect(fcsDemo.querySelector('[data-created]')!.textContent).toBe('1')
  })

  it('has no axe violations on the section or the open FormContainer', async () => {
    const { root } = await mountLesson(doubleSubmit)
    await expectNoAxeViolations(root)
    await openDemo(root, 'fcs')
    await expectNoAxeViolations(fcsIn(root).querySelector('dialog')!)
  })
})
