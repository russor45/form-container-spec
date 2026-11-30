import { LitElement } from 'lit'
import type { ActionCloseReason, Slots, SubmitResult } from './types.js'

/** Stub: public surface only, used to confirm that the conformance suite runs. */
export class FcsFormContainer extends LitElement {
  slots: Slots = {}
  isDirty = false
  isSubmitting = false
  submitResult: SubmitResult | null = null

  resetDirtyBaseline(): void {}

  requestClose(_reason: ActionCloseReason): void {}
}
