import { useRef, useState, type ReactNode } from 'react'
import {
  FormContainer,
  FormContainerContent,
  POSITIONS,
  type CloseReason,
  type FormContainerHandle,
  type FormValues,
  type Position,
  type SubmitResult,
} from '../src/components/base/form-container'
import { Button } from '../src/components/ui/button'

const OUTCOMES = ['success', 'error', 'blocked', 'throw'] as const
type Outcome = (typeof OUTCOMES)[number]
const POSITIONED = POSITIONS.filter((value) => value !== 'inline')

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

const emailError = (result: SubmitResult | null): string | undefined =>
  result?.status === 'error' ? result.errors.fields?.email : undefined

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      {children}
    </label>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby={id}>
      <h2 id={id} className="font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export function App() {
  const [outcome, setOutcome] = useState<Outcome>('success')
  const [mobileChoice, setMobileChoice] = useState<Position | ''>('')
  const [outsideForm, setOutsideForm] = useState(false)
  const [basicOpen, setBasicOpen] = useState(false)
  const [basicPosition, setBasicPosition] = useState<Position>('center')
  const [entries, setEntries] = useState<string[]>([])

  const log = (entry: string): void => setEntries((current) => [entry, ...current].slice(0, 12))
  const [remind, setRemind] = useState(false)
  const [remindSeconds, setRemindSeconds] = useState('3')
  const [reminder, setReminder] = useState(false)
  const closeTo = (setOpen: (open: boolean) => void) => (open: false, details: { reason: CloseReason }) => {
    log(`onOpenChange(false, ${details.reason})`)
    setOpen(open)
  }

  async function slowSubmit(data: FormValues): Promise<SubmitResult> {
    log(`onSubmit(${JSON.stringify(data)})`)
    await wait(1500)
    switch (outcome) {
      case 'error':
        return {
          status: 'error',
          errors: { fields: { email: 'That address is already taken' }, global: ['The server rejected the change.'] },
          retry: () => log('retry()'),
        }
      case 'blocked':
        return { status: 'blocked', reason: 'You do not have permission to change this profile.' }
      case 'throw':
        throw new Error('This text must never reach the user')
      default:
        return { status: 'success' }
    }
  }

  const [guardedOpen, setGuardedOpen] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const confirmContainer = useRef<FormContainerHandle>(null)
  const confirmDiscard = (): boolean => !confirmContainer.current?.isDirty || window.confirm('Discard changes?')

  const [loadedOpen, setLoadedOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [city, setCity] = useState('')
  const loadedContainer = useRef<FormContainerHandle>(null)

  async function openLoaded(): Promise<void> {
    setCity('')
    setLoading(true)
    setLoadedOpen(true)
    await wait(800)
    setCity('London')
    setLoading(false)
    loadedContainer.current?.resetDirtyBaseline()
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Form Container Specification playground</h1>
        <p className="text-sm text-muted-foreground">
          Resize the window below 768px to see positioned containers move to their mobile position.
        </p>
      </header>

      <Section id="positions" title="Positions and options">
        <div className="flex flex-wrap gap-4">
          <Field label="Submit outcome">
            <select value={outcome} onChange={(event) => setOutcome(event.target.value as Outcome)}>
              {OUTCOMES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </Field>
          <Field label="Mobile position">
            <select value={mobileChoice} onChange={(event) => setMobileChoice(event.target.value as Position | '')}>
              <option value="">default mapping</option>
              {POSITIONED.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={outsideForm} onChange={(event) => setOutsideForm(event.target.checked)} />
            Footer outside the form
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={remind}
              onChange={(event) => {
                setRemind(event.target.checked)
                setReminder(false)
              }}
            />
            Remind about unsaved changes
          </label>
          <Field label="Remind after (seconds)">
            <input
              type="number"
              min={1}
              value={remindSeconds}
              disabled={!remind}
              onChange={(event) => setRemindSeconds(event.target.value)}
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          {POSITIONS.map((value) => (
            <Button
              key={value}
              variant="outline"
              onClick={() => {
                setBasicPosition(value)
                setBasicOpen(true)
              }}
            >
              {value}
            </Button>
          ))}
        </div>
        <FormContainer
          position={basicPosition}
          mobilePosition={basicPosition === 'inline' ? undefined : mobileChoice || undefined}
          footerPlacement={outsideForm ? 'outsideForm' : 'insideForm'}
          open={basicOpen}
          onOpenChange={closeTo(setBasicOpen)}
          onSubmit={slowSubmit}
          onCloseComplete={() => {
            setReminder(false)
            log('onCloseComplete')
          }}
          onDirtyChange={(isDirty) => {
            if (!isDirty) setReminder(false)
            log(`onDirtyChange(${isDirty})`)
          }}
          dirtyInactivityMs={remind ? Number(remindSeconds) * 1000 : undefined}
          onDirtyInactivity={() => {
            setReminder(true)
            log('onDirtyInactivity')
          }}
          className={basicPosition === 'inline' ? 'rounded-lg border p-4' : undefined}
          title="Edit profile"
          description="Changes are saved to a pretend server."
        >
          {({ submitResult }) => (
            <FormContainerContent>
              <p role="status" className="text-sm text-destructive">
                {reminder ? 'You have unsaved changes. Save them, or keep editing.' : ''}
              </p>
              <Field label="Name"><input name="name" required defaultValue="Ada Lovelace" /></Field>
              <div className="flex flex-col gap-1 text-sm">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  aria-invalid={Boolean(emailError(submitResult))}
                  aria-describedby="email-error"
                />
                <span id="email-error" className="text-destructive">{emailError(submitResult)}</span>
              </div>
              <Field label="Bio"><textarea name="bio" rows={4} /></Field>
            </FormContainerContent>
          )}
        </FormContainer>
      </Section>

      <Section id="guards" title="Guarded close (preventCloseWhenDirty)">
        <div><Button variant="outline" onClick={() => setGuardedOpen(true)}>Open guarded panel</Button></div>
        <FormContainer
          position="right"
          open={guardedOpen}
          onOpenChange={closeTo(setGuardedOpen)}
          onSubmit={slowSubmit}
          preventCloseWhenDirty
          title="Guarded panel"
          footer={({ requestClose, isSubmitting }) => (
            <>
              <Button type="button" variant="ghost" onClick={() => setGuardedOpen(false)}>Discard changes</Button>
              <Button type="button" variant="outline" onClick={() => requestClose('cancel')}>Cancel</Button>
              <Button type="submit" aria-disabled={isSubmitting || undefined}>Save</Button>
            </>
          )}
        >
          <Field label="Title"><input name="title" /></Field>
        </FormContainer>
      </Section>

      <Section id="confirm" title="Confirm before closing (onCloseStart)">
        <div><Button variant="outline" onClick={() => setConfirmOpen(true)}>Open confirm dialog</Button></div>
        <FormContainer
          ref={confirmContainer}
          position="center"
          open={confirmOpen}
          onOpenChange={closeTo(setConfirmOpen)}
          onSubmit={slowSubmit}
          onCloseStart={confirmDiscard}
          title="Edit item"
        >
          <Field label="Description"><textarea name="description" /></Field>
        </FormContainer>
      </Section>

      <Section id="loaded" title="Values loaded after opening (resetDirtyBaseline)">
        <div><Button variant="outline" onClick={openLoaded}>Edit record</Button></div>
        <FormContainer
          ref={loadedContainer}
          position="bottom"
          open={loadedOpen}
          onOpenChange={closeTo(setLoadedOpen)}
          onSubmit={slowSubmit}
          closeOnSuccess={false}
          title="Edit record"
        >
          {({ isDirty }) => (
            <>
              <Field label="City">
                <input
                  name="city"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  placeholder={loading ? 'Loading…' : ''}
                />
              </Field>
              <p className="text-sm text-muted-foreground">isDirty: {String(isDirty)}</p>
            </>
          )}
        </FormContainer>
      </Section>

      <Section id="events" title="Events">
        <ol className="rounded-md bg-muted p-3 font-mono text-xs">
          {entries.map((entry, index) => <li key={index}>{entry}</li>)}
          {!entries.length && <li>No events yet.</li>}
        </ol>
      </Section>
    </main>
  )
}
