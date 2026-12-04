import { describe, expect, it } from 'vitest'
import { lateLoad } from '../../src/lessons/06-late-load.ts'
import { byText, expectNoAxeViolations, fcsIn, mountLesson, openDemo, settle, typeInto, wait } from '../helpers.ts'

const nameOf = (root: Element) => root.querySelector<HTMLInputElement>('input[name=name]')

async function openFcs() {
  const mounted = await mountLesson(lateLoad)
  await openDemo(mounted.root, 'fcs')
  return { ...mounted, el: fcsIn(mounted.root) }
}

const loaded = async (el: HTMLElement) => {
  await wait(1000)
  await settle(el)
}

describe('lesson 6: The record loads after the form opens', () => {
  it('typical: reads "unsaved changes" right after the load', async () => {
    const { root } = await mountLesson(lateLoad)
    const typical = await openDemo(root, 'typical')
    expect(typical.querySelector<HTMLElement>('[data-unsaved]')!.hidden).toBe(true)
    await loaded(typical)
    expect(nameOf(typical)!.value).toBe('Ada Lovelace')
    expect(typical.querySelector<HTMLElement>('[data-unsaved]')!.hidden).toBe(false)
  })

  it('typical: saving before the load saves blanks', async () => {
    const { root } = await mountLesson(lateLoad)
    const typical = await openDemo(root, 'typical')
    byText(typical, 'button', 'Save').click()
    await wait(1000)
    await settle(typical)
    expect(typical.querySelector('[data-last-saved]')!.textContent).toContain('name ""')
  })

  it('FormContainer: clean after the load', async () => {
    const { el } = await openFcs()
    expect(nameOf(el)).toBeNull()
    await loaded(el)
    expect(nameOf(el)!.value).toBe('Ada Lovelace')
    expect(el.isDirty).toBe(false)
    await expectNoAxeViolations(el.querySelector('dialog')!)
  })

  it('FormContainer: switching record starts over and loads the new one clean', async () => {
    const { el } = await openFcs()
    await loaded(el)
    typeInto(nameOf(el)!, 'Ada L.')
    await wait(50)
    expect(el.isDirty).toBe(true)
    const record = el.querySelector<HTMLSelectElement>('select[data-record]')!
    record.value = 'grace'
    record.dispatchEvent(new Event('change', { bubbles: true }))
    await settle(el)
    expect(el.formKey).toBe('grace')
    expect(nameOf(el)).toBeNull()
    await loaded(el)
    expect(nameOf(el)!.value).toBe('Grace Hopper')
    expect(el.isDirty).toBe(false)
  })

  it('FormContainer: a submit before the load is blocked and saves nothing', async () => {
    const { el, host, server } = await openFcs()
    expect(byText(el, 'button', 'Save').disabled).toBe(true)
    el.querySelector('form')!.requestSubmit()
    await wait(30)
    expect(host.observer!.log.filter((e) => e.kind === 'result').map((e) => e.detail)).toEqual(['blocked'])
    await loaded(el)
    expect(server.created).toBe(0)
  })

  it('FormContainer: Start over restores the loaded values', async () => {
    const { el } = await openFcs()
    await loaded(el)
    typeInto(nameOf(el)!, 'Someone else')
    byText(el, 'button', 'Start over').click()
    await settle(el)
    await wait(30)
    expect(nameOf(el)!.value).toBe('Ada Lovelace')
    expect(el.isDirty).toBe(false)
  })
})
