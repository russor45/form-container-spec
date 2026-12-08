import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { valuesElsewhere } from '../../src/lessons/10-values-elsewhere.ts'
import { byText, expectNoAxeViolations, fcsIn, mountLesson, openDemo, settle, typeInto, wait } from '../helpers.ts'

const tagsIn = (root: Element) =>
  [...root.querySelectorAll('ul[aria-label="Tags"] li span')].map((el) => el.textContent?.trim())

const add = (root: Element, tag: string) => byText(root, 'button', `Add ${tag}`).click()
const remove = (root: Element, tag: string) =>
  root.querySelector<HTMLButtonElement>(`button[aria-label="Remove ${tag}"]`)!.click()

async function openFcs() {
  const mounted = await mountLesson(valuesElsewhere)
  await openDemo(mounted.root, 'fcs')
  const el = fcsIn(mounted.root)
  const dialog = el.querySelector('dialog')!
  const act = async (fn: () => void) => {
    fn()
    await settle(el)
  }
  return { ...mounted, el, dialog, act, log: () => mounted.host.observer!.log }
}

describe("lesson 10: The values aren't in the form", () => {
  it('typical: an added tag goes unnoticed, so Escape loses it', async () => {
    const { root } = await mountLesson(valuesElsewhere)
    const typical = await openDemo(root, 'typical')
    add(typical, 'urgent')
    await settle(typical)
    expect(tagsIn(typical)).toEqual(['Docs', 'Review', 'urgent'])
    typical.querySelector<HTMLInputElement>('input')!.focus()
    await userEvent.keyboard('{Escape}')
    await settle(typical)
    expect(typical.querySelector('dialog')!.open).toBe(false)
    await openDemo(root, 'typical')
    expect(tagsIn(typical)).toEqual(['Docs', 'Review'])
  })

  it('typical: its guard does see a named field, which it reads from the form', async () => {
    const { root } = await mountLesson(valuesElsewhere)
    const typical = await openDemo(root, 'typical')
    const title = typical.querySelector<HTMLInputElement>('input')!
    title.focus()
    typeInto(title, 'Ship it')
    await userEvent.keyboard('{Escape}')
    await settle(typical)
    expect(typical.querySelector('dialog')!.open).toBe(true)
    expect(typical.textContent).toContain('You have unsaved changes.')
    byText(typical, 'button', 'Discard changes').click()
    await settle(typical)
    expect(typical.querySelector('dialog')!.open).toBe(false)
  })

  it('FCS: an added tag is an unsaved change, and Escape is refused', async () => {
    const { el, dialog, act } = await openFcs()
    await act(() => add(el, 'urgent'))
    expect(el.isDirty).toBe(true)
    el.querySelector<HTMLInputElement>('input')!.focus()
    await userEvent.keyboard('{Escape}')
    await wait(50)
    expect(dialog.open).toBe(true)
    expect(tagsIn(el)).toEqual(['Docs', 'Review', 'urgent'])
    await expectNoAxeViolations(dialog)
  })

  it('FCS: the same tags in another order and case are not a change', async () => {
    const { el, act } = await openFcs()
    await act(() => remove(el, 'Docs'))
    expect(el.isDirty).toBe(true)
    await act(() => add(el, 'docs'))
    expect(tagsIn(el)).toEqual(['Review', 'docs'])
    expect(el.isDirty).toBe(false)
  })

  it('FCS: submits the held values, which have no named controls', async () => {
    const { el, act, log } = await openFcs()
    await act(() => add(el, 'urgent'))
    el.querySelector('form')!.requestSubmit()
    await wait(50)
    const submit = log().find((entry) => entry.kind === 'submit')!
    expect(JSON.parse(submit.detail)).toEqual({ title: 'Release notes', tags: ['Docs', 'Review', 'urgent'] })
    expect(el.querySelector('[name]')).toBeNull()
  })

  it('FCS: Discard closes, and the next opening starts from the saved values', async () => {
    const { root, el, act } = await openFcs()
    await act(() => add(el, 'urgent'))
    byText(el, 'button', 'Discard changes').click()
    await wait(400)
    expect(el.open).toBe(false)
    await openDemo(root, 'fcs')
    expect(tagsIn(el)).toEqual(['Docs', 'Review'])
    expect(el.isDirty).toBe(false)
  })

  it('marks its three steps done from the dirty-change log', async () => {
    const { el, act, log, host } = await openFcs()
    const done = () => valuesElsewhere.steps.map((step) => step.done!(log(), host.observer!.snapshot()))
    expect(done()).toEqual([false, false, false])
    await act(() => add(el, 'urgent'))
    await wait(400)
    expect(done()).toEqual([true, false, false])
    await act(() => remove(el, 'urgent'))
    await wait(400)
    expect(done()).toEqual([true, true, false])
    await act(() => remove(el, 'Docs'))
    await wait(400)
    await act(() => add(el, 'docs'))
    await wait(400)
    expect(done()).toEqual([true, true, true])
  })
})
