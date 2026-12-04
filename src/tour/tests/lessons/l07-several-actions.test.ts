import { describe, expect, it } from 'vitest'
import { severalActions } from '../../src/lessons/07-several-actions.ts'
import { byText, expectNoAxeViolations, fcsIn, mountLesson, openDemo, typeInto, wait } from '../helpers.ts'

async function openFcs() {
  const mounted = await mountLesson(severalActions)
  await openDemo(mounted.root, 'fcs')
  const el = fcsIn(mounted.root)
  return { ...mounted, el, submits: () => mounted.host.observer!.log.filter((e) => e.kind === 'submit') }
}

describe('lesson 7: One form, several actions', () => {
  it('Publish submits arrays for multi-value fields, and says which button', async () => {
    const { el, submits } = await openFcs()
    typeInto(el.querySelector<HTMLInputElement>('input[name=title]')!, 'Hello')
    for (const box of [...el.querySelectorAll<HTMLInputElement>('input[name=tags]')].slice(0, 2)) box.click()
    const reviewers = el.querySelector<HTMLSelectElement>('select[name=reviewers]')!
    for (const option of [...reviewers.options].slice(0, 2)) option.selected = true
    reviewers.dispatchEvent(new Event('change', { bubbles: true }))
    typeInto(el.querySelector<HTMLTextAreaElement>('textarea[name=summary]')!, 'A summary')
    byText(el, 'button', 'Publish').click()
    await wait(50)
    const detail = submits()[0]!.detail
    expect(detail.endsWith(' via publish')).toBe(true)
    const data = JSON.parse(detail.replace(/ via publish$/, ''))
    expect(data.tags).toHaveLength(2)
    expect(Array.isArray(data.reviewers)).toBe(true)
    expect(data.attachment).toMatch(/^File\(/)
  })

  it('Save draft comes first in tree order', async () => {
    const { el } = await openFcs()
    const submitButtons = [...el.querySelectorAll<HTMLButtonElement>('button[type=submit]')]
    expect(submitButtons.map((b) => b.value)).toEqual(['draft', 'publish'])
    await expectNoAxeViolations(el.querySelector('dialog')!)
  })

  it('native validation blocks an empty required summary; turned off, the submit goes through', async () => {
    const { el, submits } = await openFcs()
    byText(el, 'button', 'Publish').click()
    await wait(50)
    expect(submits()).toHaveLength(0)
    const toggle = el.querySelector<HTMLInputElement>('input[data-native-validation]')!
    toggle.click()
    await el.updateComplete
    expect(el.nativeValidation).toBe(false)
    byText(el, 'button', 'Publish').click()
    await wait(50)
    expect(submits()).toHaveLength(1)
  })
})
