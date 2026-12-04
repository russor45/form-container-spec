import { describe, expect, it } from 'vitest'
import { dirty } from '../../src/lessons/02-dirty.ts'
import { byText, expectNoAxeViolations, fcsIn, mountLesson, openDemo, typeInto, wait } from '../helpers.ts'

async function openFcs() {
  const mounted = await mountLesson(dirty)
  await openDemo(mounted.root, 'fcs')
  const el = fcsIn(mounted.root)
  const name = () => el.querySelector<HTMLInputElement>('input[name=name]')!
  return { ...mounted, el, name, log: () => mounted.host.observer!.log }
}

describe('lesson 2: Did anything actually change?', () => {
  it('is dirty after an edit, and clean again after reverting it', async () => {
    const { el, name } = await openFcs()
    const original = name().value
    typeInto(name(), 'Grace')
    expect(el.isDirty).toBe(true)
    typeInto(name(), original)
    expect(el.isDirty).toBe(false)
  })

  it('debounces onDirtyChange: five quick keystrokes, one notification', async () => {
    const { name, log } = await openFcs()
    const original = name().value
    for (const value of [`${original}x`, `${original}xy`, original, `${original}z`, `${original}zz`]) {
      typeInto(name(), value)
      await wait(20)
    }
    const changes = () => log().filter((e) => e.kind === 'dirty-change')
    expect(changes()).toHaveLength(0)
    await wait(400)
    expect(changes().map((e) => e.detail)).toEqual(['true'])
  })

  it('does not carry values from one opening to the next', async () => {
    const { root, el, name } = await openFcs()
    const original = name().value
    typeInto(name(), 'Something else')
    el.open = false
    await wait(400)
    await openDemo(root, 'fcs')
    expect(name().value).toBe(original)
    expect(el.isDirty).toBe(false)
  })

  it('"Mark as saved" makes the current values the clean state', async () => {
    const { el, name } = await openFcs()
    typeInto(name(), 'Grace')
    byText(el, 'button', 'Mark as saved').click()
    await el.updateComplete
    await wait(20)
    expect(el.isDirty).toBe(false)
    expect(name().value).toBe('Grace')
    await expectNoAxeViolations(el.querySelector('dialog')!)
  })
})
