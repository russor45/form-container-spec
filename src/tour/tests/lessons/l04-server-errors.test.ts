import { describe, expect, it } from 'vitest'
import { GENERIC_ERROR_MESSAGE } from '../../../reference-implementations/lit/src/outcome.ts'
import { serverErrors } from '../../src/lessons/04-server-errors.ts'
import { byText, expectNoAxeViolations, fcsIn, mountLesson, openDemo, settle, typeInto, wait } from '../helpers.ts'

const pick = (select: HTMLSelectElement, value: string) => {
  select.value = value
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

async function openFcs(outcome: string) {
  const mounted = await mountLesson(serverErrors)
  const demo = await openDemo(mounted.root, 'fcs')
  const el = fcsIn(mounted.root)
  typeInto(el.querySelector<HTMLInputElement>('input[name=name]')!, 'Ada')
  typeInto(el.querySelector<HTMLInputElement>('input[name=email]')!, 'ada@example.com')
  pick(el.querySelector<HTMLSelectElement>('select[data-outcome]')!, outcome)
  return { ...mounted, demo, el }
}

const submit = async (el: HTMLElement, waitMs = 700) => {
  byText(el, 'button', 'Save').click()
  await wait(waitMs)
  await settle(el)
}

describe('lesson 4: The server said no, and nobody saw it', () => {
  it('typical: a crash shows the raw exception text', async () => {
    const { root } = await mountLesson(serverErrors)
    const typical = await openDemo(root, 'typical')
    pick(typical.querySelector<HTMLSelectElement>('select[data-outcome]')!, 'crash')
    typeInto(typical.querySelector<HTMLInputElement>('input[name=email]')!, 'ada@example.com')
    byText(typical, 'button', 'Save').click()
    await wait(700)
    await settle(typical)
    expect(typical.querySelector('[data-status]')!.textContent).toContain('TypeError')
  })

  it('FormContainer: a rejected email shows its error right after the field', async () => {
    const { el } = await openFcs('reject-email')
    await submit(el)
    const email = el.querySelector<HTMLInputElement>('input[name=email]')!
    expect(email.nextElementSibling!.textContent!.trim()).toBe('That email is already registered.')
    expect(email.getAttribute('aria-invalid')).toBe('true')
    expect(email.getAttribute('aria-describedby')).toBe(email.nextElementSibling!.id)
    await expectNoAxeViolations(el.querySelector('dialog')!)
  })

  it('FormContainer: a crash offers Retry, which saves once the server is back', async () => {
    const { el, server } = await openFcs('crash')
    await submit(el)
    const retry = byText(el.querySelector('[data-fcs-region="notifications"]')!, 'button', 'Retry')
    pick(el.querySelector<HTMLSelectElement>('select[data-outcome]')!, 'succeed')
    retry.click()
    await wait(1200)
    expect(el.open).toBe(false)
    expect(server.created).toBe(1)
  })

  it('FormContainer: a raw exception never reaches the screen', async () => {
    const { el } = await openFcs('throw-raw')
    await submit(el)
    const text = el.textContent!
    expect(text).not.toContain('TypeError')
    expect(text).not.toContain('Failed to fetch')
    expect(text).toContain(GENERIC_ERROR_MESSAGE)
  })

  it('discarding a hanging submit: the late answer never shows on the next opening', async () => {
    const { el, demo, server } = await openFcs('hang')
    byText(el, 'button', 'Save').click()
    await wait(100)
    expect(el.isSubmitting).toBe(true)
    el.open = false
    await wait(400)
    demo.querySelector<HTMLButtonElement>('[data-open]')!.click()
    await settle(demo)
    expect(el.submitResult).toBeNull()
    expect(demo.querySelector('[data-created]')!.textContent).toBe('0')
    await wait(3200)
    await settle(demo)
    expect(el.open).toBe(true)
    expect(el.submitResult).toBeNull()
    expect(el.querySelector('[data-fcs-region="notifications"]')!.textContent!.trim()).toBe('')
    expect(el.querySelector('input[name=email]')!.nextElementSibling!.textContent!.trim()).toBe('')
    // The server did save it in the end: the counter tells the server's truth.
    expect(server.created).toBe(1)
  })
})
