import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { lostWork } from '../../src/lessons/05-lost-work.ts'
import { byText, demoRoot, expectNoAxeViolations, fcsIn, mountLesson, openDemo, settle, typeInto, wait } from '../helpers.ts'

async function openFcs(mode: 'block' | 'ask', inactivityMs?: number) {
  const mounted = await mountLesson(lostWork)
  const demo = demoRoot(mounted.root, 'fcs')
  demo.querySelector<HTMLInputElement>(`input[type=radio][value=${mode}]`)!.click()
  if (inactivityMs) (demo as unknown as { inactivityMs: number }).inactivityMs = inactivityMs
  await openDemo(mounted.root, 'fcs')
  const el = fcsIn(mounted.root)
  const notes = el.querySelector<HTMLTextAreaElement>('textarea[name=notes]')!
  notes.focus()
  typeInto(notes, 'Ten minutes of careful notes')
  await wait(50)
  return { ...mounted, el, notes, log: () => mounted.host.observer!.log }
}

const closes = (log: readonly { kind: string; detail: string }[]) =>
  log.filter((e) => e.kind === 'open-change' && e.detail.startsWith('closed'))

describe('lesson 5: They closed it and lost 10 minutes of work', () => {
  it('typical: Escape closes and the typing is gone on reopening', async () => {
    const { root } = await mountLesson(lostWork)
    const typical = await openDemo(root, 'typical')
    const notes = typical.querySelector<HTMLTextAreaElement>('textarea')!
    notes.focus()
    typeInto(notes, 'Ten minutes of careful notes')
    await userEvent.keyboard('{Escape}')
    await settle(typical)
    expect(typical.querySelector('dialog')!.open).toBe(false)
    await openDemo(root, 'typical')
    expect(typical.querySelector('textarea')!.value).toBe('')
  })

  it('Block: Escape is rejected while dirty, and Discard closes', async () => {
    const { el, notes, log } = await openFcs('block')
    await userEvent.keyboard('{Escape}')
    await wait(50)
    expect(el.querySelector('dialog')!.open).toBe(true)
    expect(notes.value).toBe('Ten minutes of careful notes')
    expect(closes(log())).toHaveLength(0)
    byText(el, 'button', 'Discard changes').click()
    await wait(400)
    expect(el.open).toBe(false)
  })

  it('Ask: Escape asks first; Keep editing stays, Discard closes with the escape reason', async () => {
    const { el, host, log } = await openFcs('ask')
    await userEvent.keyboard('{Escape}')
    await settle(el)
    expect(host.observer!.snapshot().state).toBe('confirmingClose')
    expect(el.querySelector('[data-fcs-region="notifications"]')!.textContent).toContain('Discard your changes?')
    await expectNoAxeViolations(el.querySelector('dialog')!)
    byText(el, 'button', 'Keep editing').click()
    await wait(30)
    expect(host.observer!.snapshot().state).toBe('idle')
    expect(el.open).toBe(true)
    await userEvent.keyboard('{Escape}')
    await settle(el)
    byText(el.querySelector('[data-fcs-region="notifications"]')!, 'button', 'Discard').click()
    await wait(400)
    expect(el.open).toBe(false)
    expect(closes(log()).map((e) => e.detail)).toEqual(['closed: escape'])
  })

  it('reminds about unsaved changes after a quiet spell', async () => {
    const { el, log } = await openFcs('block', 200)
    await wait(400)
    await settle(el)
    expect(log().some((e) => e.kind === 'dirty-inactivity')).toBe(true)
    expect(el.querySelector('[data-fcs-region="notifications"]')!.textContent).toContain('You have unsaved changes.')
  })
})
