import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core'
import {
  FCS_SLOTS,
  FcsFormContainer,
  type CloseRequest,
  type CloseStartHandler,
  type DirtyInactivityHandler,
  type FcsPosition,
  type SubmitHandler,
  type SubmitResult,
} from '../src/public-api'

const OUTCOMES = ['success', 'error', 'blocked', 'throw'] as const
type Outcome = (typeof OUTCOMES)[number]

const POSITIONS: readonly FcsPosition[] = ['center', 'left', 'right', 'top', 'bottom', 'inline']

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

@Component({
  selector: 'app-root',
  imports: [FcsFormContainer, FCS_SLOTS],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly outcomes = OUTCOMES
  protected readonly positions = POSITIONS
  protected readonly positioned = POSITIONS.filter((value) => value !== 'inline')

  protected readonly outcome = signal<Outcome>('success')
  protected readonly mobileChoice = signal<FcsPosition | ''>('')
  protected readonly outsideForm = signal(false)
  protected readonly basicOpen = signal(false)
  protected readonly basicPosition = signal<FcsPosition>('center')
  protected readonly entries = signal<string[]>([])

  protected readonly remind = signal(false)
  protected readonly remindSeconds = signal('3')
  protected readonly reminder = signal(false)

  protected readonly guardedOpen = signal(false)
  protected readonly confirmOpen = signal(false)

  protected readonly loadedOpen = signal(false)
  protected readonly loading = signal(false)
  protected readonly city = signal('')

  private readonly confirmContainer = viewChild.required<FcsFormContainer>('confirmContainer')
  private readonly loadedContainer = viewChild.required<FcsFormContainer>('loadedContainer')

  protected log(entry: string): void {
    this.entries.update((current) => [entry, ...current].slice(0, 12))
  }

  protected logClose({ reason }: CloseRequest): void {
    this.log(`onOpenChange(false, ${reason})`)
  }

  protected openBasic(position: FcsPosition): void {
    this.basicPosition.set(position)
    this.basicOpen.set(true)
  }

  protected setRemind(on: boolean): void {
    this.remind.set(on)
    this.reminder.set(false)
  }

  protected basicClosed(): void {
    this.reminder.set(false)
    this.log('onCloseComplete')
  }

  protected basicDirtyChanged(isDirty: boolean): void {
    if (!isDirty) this.reminder.set(false)
    this.log(`onDirtyChange(${isDirty})`)
  }

  protected emailError(result: SubmitResult | null): string {
    return (result?.status === 'error' && result.errors.fields?.['email']) || ''
  }

  // Handlers are arrow functions: the container calls them without a `this`.
  protected readonly remindNow: DirtyInactivityHandler = () => {
    this.reminder.set(true)
    this.log('onDirtyInactivity')
  }

  protected readonly slowSubmit: SubmitHandler = async (data) => {
    this.log(`onSubmit(${JSON.stringify(data)})`)
    await wait(1500)
    switch (this.outcome()) {
      case 'error':
        return {
          status: 'error',
          errors: { fields: { email: 'That address is already taken' }, global: ['The server rejected the change.'] },
          retryable: true,
        }
      case 'blocked':
        return { status: 'blocked', reason: 'You do not have permission to change this profile.' }
      case 'throw':
        throw new Error('This text must never reach the user')
      default:
        return { status: 'success' }
    }
  }

  protected readonly confirmDiscard: CloseStartHandler = () =>
    !this.confirmContainer().isDirty() || window.confirm('Discard changes?')

  protected async openLoaded(): Promise<void> {
    this.city.set('')
    this.loading.set(true)
    this.loadedOpen.set(true)
    await wait(800)
    this.city.set('London')
    this.loading.set(false)
    this.loadedContainer().resetDirtyBaseline()
  }
}
