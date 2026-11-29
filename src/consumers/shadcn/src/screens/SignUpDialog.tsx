import { useId, type ComponentProps } from 'react'
import { FormContainer, type CloseReason, type FormValues, type SubmitResult } from '@/components/base/form-container'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

const FIELDS: { name: string; label: string; attributes: ComponentProps<'input'> }[] = [
  { name: 'email', label: 'Email', attributes: { type: 'email', required: true, autoComplete: 'email' } },
  {
    name: 'password',
    label: 'Password',
    attributes: { type: 'password', required: true, minLength: 8, autoComplete: 'new-password' },
  },
  {
    name: 'confirmPassword',
    label: 'Confirm password',
    attributes: { type: 'password', required: true, autoComplete: 'new-password' },
  },
]

function fieldError(result: SubmitResult | null, name: string): string | undefined {
  return result?.status === 'error' ? result.errors.fields?.[name] : undefined
}

/** The messages that no field on this screen shows. */
function formMessages(result: SubmitResult | null): string[] {
  if (result?.status === 'blocked') return [result.reason]
  if (result?.status !== 'error') return []
  const unplaced = Object.entries(result.errors.fields ?? {})
    .filter(([name]) => !FIELDS.some((field) => field.name === name))
    .map(([name, message]) => `${name}: ${message}`)
  return [...(result.errors.global ?? []), ...unplaced]
}

interface SignUpDialogProps {
  open: boolean
  onOpenChange: (open: boolean, details?: { reason: CloseReason }) => void
  api?: Api
  /** `undefined` uses the default timeout of `settle`. */
  timeoutMs?: number
}

export function SignUpDialog({ open, onOpenChange, api = defaultApi, timeoutMs }: SignUpDialogProps) {
  const id = useId()

  async function signUp(data: FormValues): Promise<void | SubmitResult> {
    if (data.password !== data.confirmPassword) {
      return { status: 'error', errors: { fields: { confirmPassword: 'Passwords do not match.' } } }
    }
    return settle(api.createAccount(data), timeoutMs)
  }

  return (
    <FormContainer
      position="center"
      title="Create account"
      labels={{ submit: 'Create account' }}
      open={open}
      onOpenChange={onOpenChange}
      onSubmit={signUp}
      // Replacing the default notifications makes this screen present every message (§6).
      notifications={({ submitResult }) => {
        const messages = formMessages(submitResult)
        if (messages.length) {
          return (
            <div role="alert" className="text-sm text-destructive">
              {messages.map((message, index) => <p key={index}>{message}</p>)}
            </div>
          )
        }
        // Field messages are outside the live region, so say that there are some.
        return submitResult?.status === 'error' && <p className="sr-only">Check the highlighted fields.</p>
      }}
    >
      {({ submitResult }) => (
        <div className="grid gap-4">
          {FIELDS.map(({ name, label, attributes }) => {
            const error = fieldError(submitResult, name)
            return (
              <div key={name} className="grid gap-2">
                <Label htmlFor={`${id}-${name}`}>{label}</Label>
                <Input
                  {...attributes}
                  id={`${id}-${name}`}
                  name={name}
                  aria-describedby={error ? `${id}-${name}-error` : undefined}
                  aria-invalid={error ? true : undefined}
                />
                <p id={`${id}-${name}-error`} className="text-sm text-destructive empty:hidden">{error}</p>
              </div>
            )
          })}
        </div>
      )}
    </FormContainer>
  )
}
