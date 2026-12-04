import { describe, expect, it } from 'vitest'
import { yourLook } from '../../src/lessons/08-your-look.ts'
import { byText, demoRoot, expectNoAxeViolations, fcsIn, mountLesson, openDemo, wait } from '../helpers.ts'

describe('lesson 8: It has to look like our app', () => {
  it('outsideForm: the footer stays visible over long content and still submits the form', async () => {
    const { root, host } = await mountLesson(yourLook)
    demoRoot(root, 'fcs').querySelector<HTMLInputElement>('input[type=radio][value=outsideForm]')!.click()
    await openDemo(root, 'fcs')
    const el = fcsIn(root)
    expect(el.footerPlacement).toBe('outsideForm')
    const form = el.querySelector('form')!
    const footer = el.querySelector<HTMLElement>('[data-fcs-region="footer"]')!
    expect(form.contains(footer)).toBe(false)
    expect(el.querySelectorAll('[data-line-item]')).toHaveLength(40)
    const content = el.querySelector<HTMLElement>('[data-fcs-region="content"]')!
    content.scrollTop = content.scrollHeight
    await wait(30)
    const dialog = el.querySelector('dialog')!
    expect(footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(dialog.getBoundingClientRect().bottom + 0.5)
    expect(footer.getBoundingClientRect().height).toBeGreaterThan(0)
    byText(footer, 'button', 'Create invoice').click()
    await wait(50)
    expect(host.observer!.log.some((e) => e.kind === 'submit')).toBe(true)
  })

  it('the header button asks to close with the cancel reason', async () => {
    const { root, host } = await mountLesson(yourLook)
    await openDemo(root, 'fcs')
    const el = fcsIn(root)
    await expectNoAxeViolations(el.querySelector('dialog')!)
    el.querySelector<HTMLButtonElement>('[data-fcs-region="header"] button[data-close]')!.click()
    await wait(30)
    expect(host.observer!.log.some((e) => e.detail === 'closed: cancel')).toBe(true)
  })
})
