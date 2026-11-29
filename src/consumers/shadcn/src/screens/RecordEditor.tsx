import { useEffect, useId, useRef, useState } from 'react'
import {
  FormContainer,
  type CloseReason,
  type FormContainerHandle,
  type FormValues,
  type SubmitResult,
} from '@/components/base/form-container'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { api as defaultApi, type Api, type RecordData } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

interface RecordEditorProps {
  open: boolean
  onOpenChange: (open: boolean, details?: { reason: CloseReason }) => void
  recordId: string
  api?: Api
  confirm?: (message: string) => boolean
}

interface Draft {
  status: 'loading' | 'ready' | 'failed'
  record: RecordData
}

const EMPTY: Draft = { status: 'loading', record: { city: '', notes: '' } }

export function RecordEditor({
  open,
  onOpenChange,
  recordId,
  api = defaultApi,
  confirm = (message) => window.confirm(message),
}: RecordEditorProps) {
  const id = useId()
  const container = useRef<FormContainerHandle>(null)

  // These values are held here, not in the DOM, so this component has to reset them (§8).
  const [{ status, record }, setDraft] = useState(EMPTY)
  const edit = (changes: Partial<RecordData>): void =>
    setDraft((draft) => ({ ...draft, record: { ...draft.record, ...changes } }))

  useEffect(() => {
    if (!open) return
    // Set when the editor closes or shows another record before this load answers.
    let superseded = false
    api.loadRecord(recordId).then(
      (loaded) => {
        if (!superseded) setDraft({ status: 'ready', record: loaded })
      },
      () => {
        if (!superseded) setDraft({ ...EMPTY, status: 'failed' })
      },
    )
    return () => {
      superseded = true
      // The next opening starts from nothing, not from this draft.
      setDraft(EMPTY)
    }
  }, [open, recordId, api])

  // The loaded values are the starting point, not an edit (§8).
  useEffect(() => {
    if (status === 'ready') container.current?.resetDirtyBaseline()
  }, [status])

  async function save(data: FormValues): Promise<SubmitResult | void> {
    // Without the loaded values there are no fields, and saving would erase the record.
    if (status !== 'ready') {
      return { status: 'blocked', reason: 'The record has not loaded, so it cannot be saved.' }
    }
    return settle(api.saveRecord(recordId, data))
  }

  return (
    <FormContainer
      ref={container}
      position="inline"
      title="Edit record"
      className="grid gap-4 rounded-lg border p-4"
      open={open}
      closeOnSuccess={false}
      onOpenChange={onOpenChange}
      onSubmit={save}
      onCloseStart={() => !container.current?.isDirty || confirm('Discard unsaved changes?')}
    >
      {({ isDirty }) => {
        if (status === 'loading') return <p>Loading…</p>
        if (status === 'failed') {
          return (
            <p role="alert" className="text-sm text-destructive">
              Could not load the record. Close the editor and try again.
            </p>
          )
        }
        return (
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor={`${id}-city`}>City</Label>
              <Input
                id={`${id}-city`}
                name="city"
                value={record.city}
                onChange={(event) => edit({ city: event.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-notes`}>Notes</Label>
              <Textarea
                id={`${id}-notes`}
                name="notes"
                value={record.notes}
                onChange={(event) => edit({ notes: event.target.value })}
              />
            </div>
            {isDirty && <p className="text-sm text-muted-foreground">Unsaved changes</p>}
          </div>
        )
      }}
    </FormContainer>
  )
}
