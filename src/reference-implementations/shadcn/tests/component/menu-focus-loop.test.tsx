// A positioned FormContainer opened from a Radix menu, popover or select must take focus once,
// without a fight between the focus trap it was opened from and its own.
import { StrictMode, useState, type ReactNode } from 'react'
import { Dialog, DropdownMenu, Popover, Select } from 'radix-ui'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/index.js'
import { createTestRoot, sleep } from './harness.js'

const LIMIT = 200
interface Entry { target: string, from: string }
let log: Entry[] = []
const original = HTMLElement.prototype.focus

function describeElement(element: Element | null): string {
  if (!element) return 'null'
  const role = element.getAttribute('role')
  const name = element.getAttribute('name')
  return `${element.tagName}${role ? `[role=${role}]` : ''}${name ? `[name=${name}]` : ''}`
}

/** Counts focus moves from the click that opens the form, and breaks a loop instead of overflowing. */
function instrument(): void {
  log = []
  HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
    if (log.length >= LIMIT) return
    const from = (new Error().stack ?? '').split('\n').slice(2, 5).map((frame) => frame.trim()).join(' <- ')
    log.push({ target: describeElement(this), from })
    original.call(this, options)
  }
}

afterEach(() => {
  HTMLElement.prototype.focus = original
  document.querySelectorAll('style[data-fc-test]').forEach((style) => style.remove())
})

function addExitAnimation(): void {
  const style = document.createElement('style')
  style.dataset.fcTest = ''
  style.textContent =
    '@keyframes fc-test-out{from{opacity:1}to{opacity:0}} .fc-test-menu[data-state=closed]{animation:fc-test-out 300ms}'
  document.head.append(style)
}

const firstField = (): HTMLElement | null => document.querySelector('[name=first]')

type Opener = (openForm: () => void) => ReactNode

function Scenario({ opener, plainDialog }: { opener: Opener, plainDialog: boolean }) {
  const [open, setOpen] = useState(false)
  const openForm = (): void => {
    instrument()
    setOpen(true)
  }
  const field = <button type="button" name="first">First field</button>
  return (
    <>
      {opener(openForm)}
      {plainDialog ? (
        <Dialog.Root open={open}>
          <Dialog.Portal>
            <Dialog.Content aria-describedby={undefined}>
              <Dialog.Title>Edit</Dialog.Title>
              {field}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : (
        <FormContainer
          open={open}
          position="right"
          title="Edit"
          onOpenChange={(next) => setOpen(next)}
          onSubmit={() => undefined}
        >
          {field}
        </FormContainer>
      )}
    </>
  )
}

function mountScenario(opener: Opener, { plainDialog = false, strict = false } = {}): void {
  const host = document.createElement('div')
  document.body.append(host)
  const { root } = createTestRoot(host)
  const scenario = <Scenario opener={opener} plainDialog={plainDialog} />
  root.render(strict ? <StrictMode>{scenario}</StrictMode> : scenario)
}

const menu = (modal: boolean): Opener => (openForm) => (
  <DropdownMenu.Root modal={modal}>
    <DropdownMenu.Trigger data-test-trigger="">…</DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content className="fc-test-menu">
        <DropdownMenu.Item onSelect={openForm}>Open form</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
)

const popover: Opener = (openForm) => (
  <Popover.Root>
    <Popover.Trigger data-test-trigger="">…</Popover.Trigger>
    <Popover.Portal>
      <Popover.Content>
        <button type="button" onClick={openForm}>Open form</button>
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
)

const select: Opener = (openForm) => (
  <Select.Root onValueChange={openForm}>
    <Select.Trigger data-test-trigger="">
      <Select.Value placeholder="Pick" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Content>
        <Select.Viewport>
          <Select.Item value="x">
            <Select.ItemText>Open form</Select.ItemText>
          </Select.Item>
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  </Select.Root>
)

const candidates = (): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>('[role=menuitem],[role=option],button'))

async function chooseFromOpener(text: string): Promise<void> {
  const trigger = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-test-trigger]')
  await expect.poll(trigger).toBeTruthy()
  await userEvent.click(trigger()!)
  await expect.poll(() => candidates().find((element) => element.textContent?.trim() === text)).toBeTruthy()
  await userEvent.click(candidates().find((element) => element.textContent?.trim() === text)!)
  await sleep(100)
}

async function expectFocusOnFirstField(): Promise<void> {
  expect(log.length, log.map((entry) => `${entry.target} <- ${entry.from}`).join('\n')).toBeLessThan(10)
  expect(document.activeElement).toBe(firstField())
}

describe('a positioned container opened from a menu, popover or select', () => {
  it('from a modal dropdown menu item', async () => {
    mountScenario(menu(true))
    await chooseFromOpener('Open form')
    await expectFocusOnFirstField()
  })

  it('from a modal dropdown menu item whose menu animates out', async () => {
    addExitAnimation()
    mountScenario(menu(true))
    await chooseFromOpener('Open form')
    await expectFocusOnFirstField()
  })

  it('from a modal dropdown menu item, in StrictMode', async () => {
    mountScenario(menu(true), { strict: true })
    await chooseFromOpener('Open form')
    await expectFocusOnFirstField()
  })

  it('from a non-modal dropdown menu item', async () => {
    mountScenario(menu(false))
    await chooseFromOpener('Open form')
    await expectFocusOnFirstField()
  })

  it('from a button in a popover', async () => {
    mountScenario(popover)
    await chooseFromOpener('Open form')
    await expectFocusOnFirstField()
  })

  it('from a select option', async () => {
    mountScenario(select)
    await chooseFromOpener('Open form')
    await expectFocusOnFirstField()
  })

  it('control: a plain Radix dialog from a modal dropdown menu item', async () => {
    mountScenario(menu(true), { plainDialog: true })
    await chooseFromOpener('Open form')
    await expectFocusOnFirstField()
  })
})
