/** Structure, regions, dialog semantics and modality (§3, §8.1, §10). */
import axe from 'axe-core'
import type { Position, SlotRenderer } from '../adapter.js'
import type { Context, Harness } from '../context.js'
import { accessibleName, isModalExposed, isNativelyInteractive, precedes, scrolls, settle, tabbables, visualOrderMatchesDom } from '../dom.js'
import { content, defaultContent, field, fixtureButton } from '../fixtures.js'
import { el } from '../nodes.js'

const POSITIONED = ['center', 'left', 'right', 'top', 'bottom'] as const
const ALL: Position[] = [...POSITIONED, 'inline']
const EDGES = ['left', 'right', 'top', 'bottom'] as const
const HEADING = 'h1, h2, h3, h4, h5, h6'
const LANDMARKS = ['banner', 'main', 'region', 'contentinfo', 'complementary', 'navigation', 'form'] as const

const nothing: SlotRenderer = () => []

export function semantics(ctx: Context): void {
  const { req, expect, page, userEvent, adapter } = ctx
  const { capabilities } = adapter

  const titleHeading = (h: Harness): HTMLElement => {
    const title = h.title()
    expect(title, 'an element carries titleId').not.toBeNull()
    return title!
  }

  // ── Structure ──────────────────────────────────────────────────────
  for (const position of ALL) {
    req('FCS-8.1-one-form', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      expect(h.scope().querySelectorAll('form')).toHaveLength(1)
    })

    for (const footerPlacement of ['insideForm', 'outsideForm'] as const) {
      const detail = `${position}, ${footerPlacement}`
      req('FCS-8.1-region-order', 'MUST', detail, async () => {
        const h = await ctx.open({ position, props: { footerPlacement } })
        const form = h.form()
        const probe = h.control('name')
        const status = h.status()!
        expect(precedes(titleHeading(h), form), 'the header precedes the form').toBe(true)
        expect(status, 'the notifications region is inside the form').not.toBeNull()
        for (const button of [h.submitButton(), h.cancelButton()]) {
          expect(precedes(probe, button), 'content precedes the footer').toBe(true)
          expect(precedes(status, button), 'notifications precede the footer').toBe(true)
        }
      })
    }

    req('FCS-8.1-footer-inside', 'MUST', position, async () => {
      const h = await ctx.open({ position, props: { footerPlacement: 'insideForm' } })
      expect(h.form().contains(h.submitButton())).toBe(true)
      expect(h.form().contains(h.cancelButton())).toBe(true)
    })

    req('FCS-8.1-footer-outside', 'MUST', position, async () => {
      const h = await ctx.open({ position, props: { footerPlacement: 'outsideForm' } })
      for (const button of [h.submitButton(), h.cancelButton()]) {
        expect(h.form().contains(button), 'outside the form').toBe(false)
        expect(precedes(h.form(), button), 'after the form').toBe(true)
        expect(h.scope().contains(button), 'inside the container').toBe(true)
      }
    })

    req('FCS-8.1-title-heading', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      expect(titleHeading(h).matches(HEADING), 'a native heading').toBe(true)
      const others = [h.scope(), ...h.scope().querySelectorAll('[role="heading"], [aria-level]')]
        .filter((element) => element.matches('[role="heading"], [aria-level]') && !element.matches(HEADING))
      expect(others).toEqual([])
    })

    req('FCS-8.1-labelledby', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      expect(h.container().getAttribute('aria-labelledby')).toBe(titleHeading(h).id)
    })

    req('FCS-8.1-status-present', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      expect(h.status()).not.toBeNull()
      expect(h.status()!.textContent?.trim()).toBe('')
    })

    req('FCS-8.1-no-landmarks', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      const scope = h.scope()
      for (const role of LANDMARKS) {
        const found = page.getByRole(role).elements().filter(
          (element) => scope.contains(element) && !(role === 'form' && position === 'inline' && element === h.form()),
        )
        expect(found.map((element) => element.outerHTML.slice(0, 120)), `${role} landmarks`).toEqual([])
      }
    })

    req('FCS-8.1-regions-not-tabbable', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      const offenders = [h.scope(), ...h.scope().querySelectorAll<HTMLElement>('*')].filter((element) => {
        if (element.closest('[data-fcs-fixture]') || isNativelyInteractive(element)) return false
        const tabindex = element.getAttribute('tabindex')
        if (tabindex === null || Number(tabindex) < 0) return false
        return !(scrolls(element) && tabbables(element).length === 0)
      })
      expect(offenders.map((element) => element.outerHTML.slice(0, 120))).toEqual([])
      const dialog = h.dialog()
      if (dialog instanceof HTMLDialogElement) expect(dialog.hasAttribute('tabindex')).toBe(false)
    })
  }

  req('FCS-8.1-notifications-after-content', 'SHOULD', async () => {
    const h = await ctx.open()
    expect(precedes(h.control('email'), h.status()!)).toBe(true)
  })

  req('FCS-8.1-form-id', 'MUST', async () => {
    const first = await ctx.open({ position: 'inline' })
    const second = await ctx.open({ position: 'inline' })
    const ids = [first.form().id, second.form().id]
    expect(ids[0]).not.toBe('')
    expect(ids[1]).not.toBe('')
    expect(ids[0]).not.toBe(ids[1])
    for (const id of ids) expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1)
  })

  req('FCS-8.1-title-id', 'MUST', async () => {
    const first = await ctx.open({ position: 'inline' })
    const second = await ctx.open({ position: 'inline' })
    const ids = [titleHeading(first).id, titleHeading(second).id]
    expect(ids[0]).not.toBe(ids[1])
    for (const id of ids) expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1)
  })

  req('FCS-8.1-default-header', 'MUST', 'title property', async () => {
    const h = await ctx.open({ props: { title: 'Edit profile' } })
    expect(titleHeading(h).matches(HEADING)).toBe(true)
    expect(titleHeading(h).textContent?.trim()).toBe('Edit profile')
  })

  req('FCS-8.1-default-header', 'MUST', 'no title', async () => {
    const h = await ctx.open()
    expect(titleHeading(h).textContent?.trim()).not.toBe('')
  })

  req('FCS-8.1-default-title', 'SHOULD', async () => {
    const h = await ctx.open()
    expect(titleHeading(h).textContent?.trim()).toBe('Form')
  })

  req('FCS-8.1-title-level', 'SHOULD', async () => {
    const h = await ctx.open()
    expect(titleHeading(h).tagName).toBe('H2')
  })

  for (const position of ['center', 'inline'] as const) {
    req('FCS-8.1-header-slot-title', 'MUST', position, async () => {
      const h = await ctx.open({
        position,
        slots: { header: (data) => el('h3', { id: data.titleId ?? '', 'data-fcs-id': 'slot-title' }, 'Slot title') },
      })
      expect(h.slot('header').titleId).toBeTruthy()
      expect(h.container().getAttribute('aria-labelledby')).toBe(h.fixture('slot-title').id)
      expect(h.scope().querySelectorAll(HEADING), 'no default heading beside the slot').toHaveLength(1)
    })
  }

  req('FCS-8.1-empty-slot', 'MUST', 'header and footer', async () => {
    const h = await ctx.open({ position: 'inline', slots: { header: nothing, footer: nothing } })
    expect(h.scope().querySelectorAll(HEADING)).toHaveLength(0)
    expect(h.buttons(capabilities.defaultLabels.submit)).toHaveLength(0)
    expect(h.buttons(capabilities.defaultLabels.cancel)).toHaveLength(0)
  })

  req('FCS-8.1-empty-slot', 'MUST', 'notifications', async () => {
    const h = await ctx.open({
      props: { onSubmit: () => ({ status: 'blocked', reason: 'Quota exceeded' }) },
      slots: { notifications: nothing },
    })
    h.form().requestSubmit()
    await h.settledWith('blocked')
    expect(h.status()!.textContent).not.toContain('Quota exceeded')
  })

  req('FCS-8.1-status-polite', 'MUST', async () => {
    const h = await ctx.open()
    const status = h.status()!
    expect(status.getAttribute('role')).toBe('status')
    expect([null, 'polite']).toContain(status.getAttribute('aria-live'))
  })

  req('FCS-8.1-inline-form-landmark', 'MUST', async () => {
    const h = await ctx.open({ position: 'inline', props: { title: 'Edit profile' } })
    expect(page.getByRole('form').elements()).toContain(h.form())
    expect(accessibleName(h.form())).toBe('Edit profile')
  })

  for (const position of POSITIONED) {
    req('FCS-8.1-positioned-form-unnamed', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      for (const attribute of ['aria-label', 'aria-labelledby', 'title']) {
        expect(h.form().hasAttribute(attribute), attribute).toBe(false)
      }
    })
  }

  req('FCS-8.1-aria-practices', 'SHOULD', 'axe-core landmark and name rules', async () => {
    const h = await ctx.open()
    const results = await axe.run(h.scope(), {
      runOnly: {
        type: 'rule',
        values: [
          'aria-allowed-attr', 'aria-dialog-name', 'aria-valid-attr', 'aria-valid-attr-value', 'button-name',
          'duplicate-id-aria', 'empty-heading', 'label', 'landmark-banner-is-top-level',
          'landmark-contentinfo-is-top-level', 'landmark-unique',
        ],
      },
    })
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ')}`)).toEqual([])
  })

  req('FCS-8.1-scroll-region-tabbable', 'SHOULD', async (test) => {
    const paragraphs = Array.from({ length: 150 }, (_, i) => el('p', {}, `Paragraph ${i + 1}`))
    const h = await ctx.open({ slots: { content: content(...paragraphs) } })
    await settle()
    const regions = [...h.scope().querySelectorAll<HTMLElement>('*')]
      .filter((element) => !element.closest('[data-fcs-fixture]') && scrolls(element) && tabbables(element).length === 0)
    if (!regions.length) test.skip('no region without focusable content scrolls')
    for (const region of regions) expect(region.getAttribute('tabindex')).toBe('0')
  })

  req('FCS-8.1-scroll-region-tabbable', 'SHOULD', 'the region holds an editing host', async () => {
    const paragraphs = Array.from({ length: 150 }, (_, i) => el('p', {}, `Paragraph ${i + 1}`))
    const h = await ctx.open({
      slots: { content: content(el('div', { id: 'fcs-editor', contenteditable: 'true' }, 'Notes'), ...paragraphs) },
    })
    await settle()
    const editor = document.getElementById('fcs-editor')!
    // A region that holds a focusable element is not given a tab stop of its own (§8.1).
    for (let node = editor.parentElement; node && node !== h.scope(); node = node.parentElement) {
      if (scrolls(node)) expect(node.hasAttribute('tabindex'), node.tagName).toBe(false)
    }
  })

  // ── Default footer ─────────────────────────────────────────────────
  req('FCS-8.1-default-footer', 'MUST', async (test) => {
    if (!capabilities.locateRegion) test.skip('the adapter does not provide locateRegion')
    const h = await ctx.open()
    const footer = h.region('footer')
    expect(footer, 'the footer region').not.toBeNull()
    expect(footer!.querySelectorAll('button, input[type="submit"], input[type="button"]')).toHaveLength(2)
  })

  for (const footerPlacement of ['insideForm', 'outsideForm'] as const) {
    req('FCS-8.1-submit-button', 'MUST', footerPlacement, async () => {
      const h = await ctx.open({ props: { footerPlacement, closeOnSuccess: false } })
      const submit = h.submitButton()
      expect(submit.type).toBe('submit')
      expect(submit.form).toBe(h.form())
      await userEvent.click(submit)
      await ctx.vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(1), ctx.wait)
    })

    req('FCS-8.1-cancel-button', 'MUST', footerPlacement, async () => {
      const h = await ctx.open({ props: { footerPlacement }, applyOpenChange: false })
      const cancel = h.cancelButton()
      expect(cancel.getAttribute('type')).toBe('button')
      await userEvent.click(cancel)
      expect(h.openChange.mock.calls).toEqual([[false, { reason: 'cancel' }]])
      expect(h.submit).not.toHaveBeenCalled()
    })

    req('FCS-8.1-button-order', 'MUST', footerPlacement, async () => {
      const h = await ctx.open({ props: { footerPlacement } })
      const pair = [h.submitButton(), h.cancelButton()]
      const [first, second] = precedes(pair[0]!, pair[1]!) ? pair : pair.reverse()
      expect(visualOrderMatchesDom(first!, second!)).toBe(true)
    })
  }

  req('FCS-8.1-outside-submit-form', 'MUST', async () => {
    const h = await ctx.open({ props: { footerPlacement: 'outsideForm' } })
    expect(h.submitButton().getAttribute('form')).toBe(h.form().id)
  })

  req('FCS-8.1-button-labels', 'MUST', async () => {
    const h = await ctx.open()
    expect(accessibleName(h.submitButton())).not.toBe('')
    expect(accessibleName(h.cancelButton())).not.toBe('')
  })

  req('FCS-8.1-button-text', 'SHOULD', async () => {
    const h = await ctx.open()
    expect(accessibleName(h.submitButton())).toBe('Save')
    expect(accessibleName(h.cancelButton())).toBe('Cancel')
  })

  // ── Dialog semantics and modality (§10) ────────────────────────────
  for (const position of POSITIONED) {
    req('FCS-10-dialog-role', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      const dialog = h.dialog()
      expect(dialog, 'the form is inside a dialog').not.toBeNull()
      expect(['dialog', 'alertdialog', null]).toContain(dialog!.getAttribute('role'))
      if (!dialog!.hasAttribute('role')) expect(dialog!.tagName).toBe('DIALOG')
    })
  }

  const content3: SlotRenderer = (data) => [...[defaultContent(data)].flat(), field('Phone', 'phone')]

  async function expectModal(position: Position): Promise<void> {
    const h = await ctx.open({ position, applyOpenChange: false, slots: { content: content3 } })
    const dialog = h.dialog()!
    expect(dialog, 'a dialog').not.toBeNull()
    expect(isModalExposed(dialog), 'exposed as modal').toBe(true)

    const presses = tabbables(dialog).length + 3
    for (let i = 0; i < presses; i++) {
      await userEvent.tab()
      expect(dialog.contains(document.activeElement), `focus stays inside after Tab ${i + 1}`).toBe(true)
    }

    if (h.opener.closest('[inert]') || dialog.matches(':modal')) return
    await h.clickOutside()
    expect(h.openerClicks(), 'the page behind does not receive clicks').toBe(0)
  }

  req('FCS-10-center-modal', 'MUST', async () => {
    await expectModal('center')
  })

  for (const position of EDGES) {
    req('FCS-10-overlay-modal', 'MUST', position, async (test) => {
      if (capabilities.renderingMode(position) !== 'overlay') test.skip(`${position} is non-blocking`)
      await expectModal(position)
    })

    req('FCS-10-non-blocking', 'MUST', position, async (test) => {
      if (capabilities.renderingMode(position) !== 'non-blocking') test.skip(`${position} is an overlay`)
      const after = document.createElement('button')
      after.textContent = 'After'
      const h = await ctx.open({ position, slots: { content: content3 } })
      document.body.append(after)
      const dialog = h.dialog()!
      expect(isModalExposed(dialog), 'not exposed as modal').toBe(false)

      let left = false
      const presses = tabbables(dialog).length + 5
      for (let i = 0; i < presses && !left; i++) {
        await userEvent.tab()
        left = !dialog.contains(document.activeElement)
      }
      expect(left, 'Tab can leave the container').toBe(true)
    })
  }

  req('FCS-10.1-inline-embedded', 'MUST', async () => {
    const h = await ctx.open({ position: 'inline', slots: { content: content(fixtureButton('only')) } })
    expect(h.host.contains(h.form()), 'rendered where it is mounted').toBe(true)
    expect(h.form().closest('[role="dialog"], [role="alertdialog"], dialog')).toBeNull()
    for (let node: HTMLElement | null = h.form(); node && node !== h.host; node = node.parentElement) {
      expect(['fixed', 'absolute']).not.toContain(getComputedStyle(node).position)
    }
    const after = document.createElement('button')
    document.body.append(after)
    const presses = tabbables(h.host).length + 1
    h.fixture('only').focus()
    for (let i = 0; i < presses && h.host.contains(document.activeElement); i++) await userEvent.tab()
    expect(h.host.contains(document.activeElement), 'no focus trap').toBe(false)
  })
}
