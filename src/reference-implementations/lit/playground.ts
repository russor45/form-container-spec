import { html, nothing } from 'lit'
import './src/index.js'
import type { Position, SlotData, SubmitResult } from './src/index.js'

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const checked = (id: string) => byId<HTMLInputElement>(id).checked

const demo = byId('demo') as HTMLElementTagNameMap['fcs-form-container']
const log = (line: string) => byId('log').prepend(`${line}\n`)

const close = () => {
  demo.open = false
}

let reminder = false
// The reminder is playground state, so the element has to be told to render its slots again.
const setReminder = (shown: boolean) => {
  reminder = shown
  demo.requestUpdate()
}

demo.slots = {
  content: ({ submitResult }: SlotData) => {
    const invalid = submitResult?.status === 'error' ? submitResult.errors.fields : undefined
    return html`
      <p role="status">${reminder ? 'You have unsaved changes. Save them, or keep editing.' : ''}</p>
      <label>Name<input name="name" value="Ada" aria-invalid=${invalid?.['name'] ? 'true' : nothing} /></label>
      <label>Email <input name="email" type="email" /></label>
      <label>
        Plan
        <select name="plan">
          <option value="basic">Basic</option>
          <option value="pro">Pro</option>
        </select>
      </label>
      <label><input name="newsletter" type="checkbox" /> Newsletter</label>
    `
  },
  // A guarded container needs a way out (spec §8, Leaving a Guarded Container).
  footer: ({ formId, isDirty, isSubmitting, requestClose }: SlotData) => html`
    <button type="button" @click=${() => requestClose('cancel')}>Cancel</button>
    <button type="button" @click=${close}>Discard changes</button>
    <button type="submit" form=${formId}>${isSubmitting ? 'Saving…' : 'Save'}</button>
    <small>${isDirty ? 'Unsaved changes' : 'No changes'}</small>
  `,
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

demo.onSubmit = async (data): Promise<SubmitResult> => {
  log(`onSubmit ${JSON.stringify(data)}`)
  await wait(1200)
  switch (byId<HTMLSelectElement>('result').value) {
    case 'error':
      return {
        status: 'error',
        errors: { fields: { name: 'That name is taken' }, global: ['Nothing was saved'] },
        retry: () => byId<HTMLFormElement>(demo.formId).requestSubmit(),
      }
    case 'blocked':
      return { status: 'blocked', reason: 'Your role does not allow this change.' }
    case 'throw':
      throw new Error('Simulated failure')
    default:
      return { status: 'success' }
  }
}
demo.onOpenChange = (open, details) => {
  log(`onOpenChange(${open}, ${details?.reason})`)
  demo.open = open
}
demo.onDirtyChange = (isDirty) => {
  if (!isDirty) setReminder(false)
  log(`onDirtyChange(${isDirty})`)
}
demo.onDirtyInactivity = () => {
  setReminder(true)
  log('onDirtyInactivity()')
}
demo.onCloseComplete = () => {
  setReminder(false)
  log('onCloseComplete()')
}

// Off until the box is ticked: without a duration, dirty inactivity is disabled.
const applyReminderSettings = () => {
  const seconds = byId<HTMLInputElement>('remind-seconds')
  seconds.disabled = !checked('remind')
  demo.dirtyInactivityMs = checked('remind') ? Number(seconds.value) * 1000 : undefined
  if (!checked('remind')) setReminder(false)
}
byId('remind').addEventListener('change', applyReminderSettings)
byId('remind-seconds').addEventListener('input', applyReminderSettings)
// The browser may restore the controls after a reload.
applyReminderSettings()

for (const position of ['center', 'left', 'right', 'top', 'bottom', 'inline'] satisfies Position[]) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = `Open ${position}`
  button.addEventListener('click', () => {
    demo.position = position
    demo.formTitle = `Edit profile (${position})`
    demo.preventCloseWhenDirty = checked('guard')
    demo.onCloseStart = checked('confirm') ? () => window.confirm('Close the form?') : undefined
    demo.footerPlacement = checked('outside') ? 'outsideForm' : 'insideForm'
    demo.closeOnSuccess = !checked('stay')
    demo.open = true
  })
  byId('openers').append(button)
}
