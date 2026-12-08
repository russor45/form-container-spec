// Repro: a positioned FormContainer opened from a reka menu/popover/select item.
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, defineComponent, h, ref, type Component } from 'vue'
import {
  DialogContent, DialogPortal, DialogRoot, DialogTitle, DialogDescription,
  DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger,
  PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger,
  SelectContent, SelectItem, SelectItemText, SelectPortal, SelectRoot, SelectTrigger, SelectValue, SelectViewport,
} from 'reka-ui'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/index.js'
import { sleep } from './harness.js'

const LIMIT = 200
interface Entry { n: number, target: string, from: string }
let log: Entry[] = []
const original = HTMLElement.prototype.focus

function describeEl(el: Element | null): string {
  if (!el) return 'null'
  const role = el.getAttribute('role')
  const name = el.getAttribute('name')
  return `${el.tagName}${role ? `[role=${role}]` : ''}${name ? `[name=${name}]` : ''}`
}

function instrument(): void {
  log = []
  HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
    if (log.length >= LIMIT) return // break the loop instead of overflowing the stack
    const frames = (new Error().stack ?? '').split('\n').slice(2, 6)
      .map((f) => f.trim().replace(/\(?https?:\/\/[^/]+\//, '').replace(/\?[^:]*/, ''))
    log.push({ n: log.length + 1, target: describeEl(this), from: frames.join(' <- ') })
    original.call(this, options)
  }
}

afterEach(() => {
  HTMLElement.prototype.focus = original
})

let unmount: (() => void) | null = null
afterEach(async () => {
  unmount?.()
  unmount = null
  await sleep(10)
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  document.querySelectorAll('style[data-fc-test]').forEach((s) => s.remove())
})

function mountScenario(opener: (openForm: () => void) => ReturnType<typeof h>, useFormContainer = true) {
  const App = defineComponent(() => {
    const open = ref(false)
    const openForm = () => { instrument(); open.value = true }
    return () => [
      opener(openForm),
      useFormContainer
        ? h(FormContainer as Component, {
            open: open.value, position: 'right', title: 'Edit',
            onOpenChange: (v: boolean) => { open.value = v },
            onSubmit: () => undefined,
          }, { content: () => h('button', { type: 'button', name: 'first' }, 'First field') })
        : h(DialogRoot, { open: open.value }, () => h(DialogPortal, () => h(DialogContent, () => [
            h(DialogTitle, () => 'Edit'), h(DialogDescription, () => 'd'),
            h('button', { type: 'button', name: 'first' }, 'First field'),
          ]))),
    ]
  })
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp(App)
  app.mount(host)
  unmount = () => app.unmount()
}

const menu = (modal: boolean) => (openForm: () => void) =>
  h(DropdownMenuRoot, { modal }, () => [
    h(DropdownMenuTrigger, { 'data-test-trigger': '' }, () => '…'),
    h(DropdownMenuPortal, () => h(DropdownMenuContent, { class: 'fc-test-menu' }, () =>
      h(DropdownMenuItem, { onSelect: openForm }, () => 'Open form'))),
  ])

async function openMenuAndChoose(itemText: string, triggerSelector = '[data-test-trigger]'): Promise<void> {
  await userEvent.click(document.querySelector<HTMLElement>(triggerSelector)!)
  const item = await expect.poll(() =>
    Array.from(document.querySelectorAll<HTMLElement>('[role=menuitem],[role=option],button'))
      .find((el) => el.textContent?.trim() === itemText)).toBeTruthy().then(() =>
    Array.from(document.querySelectorAll<HTMLElement>('[role=menuitem],[role=option],button'))
      .find((el) => el.textContent?.trim() === itemText)!)
  await userEvent.click(item)
  await sleep(100)
}

function report(name: string): void {
  console.info(`\n=== ${name}: ${log.length} focus() calls, active=${describeEl(document.activeElement)}`)
  for (const e of log.slice(0, 14)) console.info(`${e.n} ${e.target}  <- ${e.from}`)
}

const first = () => document.querySelector('[name=first]')

function addExitAnimation(): void {
  const style = document.createElement('style')
  style.dataset.fcTest = ''
  style.textContent = '@keyframes fc-test-out{from{opacity:1}to{opacity:0}} .fc-test-menu[data-state=closed]{animation:fc-test-out 300ms}'
  document.head.append(style)
}

describe('positioned FormContainer opened from a menu-like item', () => {
  it('modal DropdownMenu → FormContainer', async () => {
    mountScenario(menu(true))
    await openMenuAndChoose('Open form')
    report('modal menu + FormContainer')
    expect(log.length).toBeLessThan(LIMIT)
    expect(document.activeElement).toBe(first())
  })

  it('modal DropdownMenu with exit animation → FormContainer', async () => {
    addExitAnimation()
    mountScenario(menu(true))
    await openMenuAndChoose('Open form')
    report('modal menu (animated exit) + FormContainer')
    expect(log.length).toBeLessThan(LIMIT)
    expect(document.activeElement).toBe(first())
  })

  it('control: modal DropdownMenu → plain reka Dialog', async () => {
    mountScenario(menu(true), false)
    await openMenuAndChoose('Open form')
    report('modal menu + plain Dialog')
    expect(log.length).toBeLessThan(LIMIT)
    expect(document.activeElement).toBe(first())
  })

  it('non-modal DropdownMenu → FormContainer', async () => {
    mountScenario(menu(false))
    await openMenuAndChoose('Open form')
    report('non-modal menu + FormContainer')
    expect(log.length).toBeLessThan(LIMIT)
    expect(document.activeElement).toBe(first())
  })

  it('Popover button → FormContainer', async () => {
    mountScenario((openForm) => h(PopoverRoot, () => [
      h(PopoverTrigger, { 'data-test-trigger': '' }, () => '…'),
      h(PopoverPortal, () => h(PopoverContent, () => h('button', { type: 'button', onClick: openForm }, 'Open form'))),
    ]))
    await openMenuAndChoose('Open form')
    report('popover + FormContainer')
    expect(log.length).toBeLessThan(LIMIT)
    expect(document.activeElement).toBe(first())
  })

  it('Select option → FormContainer', async () => {
    mountScenario((openForm) => h(SelectRoot, { 'onUpdate:modelValue': openForm }, () => [
      h(SelectTrigger, { 'data-test-trigger': '' }, () => h(SelectValue, { placeholder: 'Pick' })),
      h(SelectPortal, () => h(SelectContent, () => h(SelectViewport, () =>
        h(SelectItem, { value: 'x' }, () => h(SelectItemText, () => 'Open form'))))),
    ]))
    await openMenuAndChoose('Open form')
    report('select + FormContainer')
    expect(log.length).toBeLessThan(LIMIT)
    expect(document.activeElement).toBe(first())
  })
})
