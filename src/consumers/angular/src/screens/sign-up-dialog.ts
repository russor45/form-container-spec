import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import {
  FCS_SLOTS,
  FcsFormContainer,
  type CloseRequest,
  type SubmitHandler,
  type SubmitResult,
} from '@/components/base/form-container'
import { Button } from '@/components/ui/button'
import { uniqueId } from '@/components/ui/ids'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle, SUBMIT_TIMEOUT_MS } from '@/lib/submit'

interface Field {
  name: string
  label: string
  type: string
  autocomplete: string
  minlength: number | null
}

const FIELDS: Field[] = [
  { name: 'email', label: 'Email', type: 'email', autocomplete: 'email', minlength: null },
  { name: 'password', label: 'Password', type: 'password', autocomplete: 'new-password', minlength: 8 },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autocomplete: 'new-password', minlength: null },
]

@Component({
  selector: 'app-sign-up-dialog',
  imports: [FcsFormContainer, FCS_SLOTS, Button],
  templateUrl: './sign-up-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignUpDialog {
  readonly open = input.required<boolean>()
  readonly api = input<Api>(defaultApi)
  /** `undefined` falls back to the default timeout of `settle`. */
  readonly timeoutMs = input<number>()
  readonly openChange = output<boolean>()
  readonly closeRequest = output<CloseRequest>()

  protected readonly fields = FIELDS
  protected readonly id = uniqueId('sign-up')

  protected readonly signUp: SubmitHandler = async (data): Promise<void | SubmitResult> => {
    if (data['password'] !== data['confirmPassword']) {
      return { status: 'error', errors: { fields: { confirmPassword: 'Passwords do not match.' } } }
    }
    return settle(this.api().createAccount(data), this.timeoutMs() ?? SUBMIT_TIMEOUT_MS)
  }

  protected fieldError(result: SubmitResult | null, name: string): string | undefined {
    return result?.status === 'error' ? result.errors.fields?.[name] : undefined
  }

  /** The messages that no field on this screen shows. */
  protected formMessages(result: SubmitResult | null): string[] {
    if (result?.status === 'blocked') return [result.reason]
    if (result?.status !== 'error') return []
    const unplaced = Object.entries(result.errors.fields ?? {})
      .filter(([name]) => !FIELDS.some((field) => field.name === name))
      .map(([name, message]) => `${name}: ${message}`)
    return [...(result.errors.global ?? []), ...unplaced]
  }
}
