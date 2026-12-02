import { ChangeDetectionStrategy, Component, effect, input, output, signal, untracked, viewChild } from '@angular/core'
import {
  FCS_SLOTS,
  FcsFormContainer,
  type CloseRequest,
  type CloseStartHandler,
  type SubmitData,
  type SubmitHandler,
  type SubmitResult,
} from '@/components/base/form-container'
import { uniqueId } from '@/components/ui/ids'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

@Component({
  selector: 'app-record-editor',
  imports: [FcsFormContainer, FCS_SLOTS],
  templateUrl: './record-editor.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecordEditor {
  readonly open = input.required<boolean>()
  readonly recordId = input.required<string>()
  readonly api = input<Api>(defaultApi)
  readonly confirm = input<(message: string) => boolean>((message) => window.confirm(message))
  readonly openChange = output<boolean>()
  readonly closeRequest = output<CloseRequest>()

  protected readonly id = uniqueId('record')
  private readonly container = viewChild.required(FcsFormContainer)

  // These values are held here, not in the DOM, so this component has to reset them (§8).
  protected readonly city = signal('')
  protected readonly notes = signal('')
  protected readonly status = signal<'loading' | 'ready' | 'failed'>('loading')
  private latestLoad = 0

  constructor() {
    effect(() => {
      this.recordId()
      if (this.open()) untracked(() => void this.load())
    })
  }

  private async load(): Promise<void> {
    const current = ++this.latestLoad
    this.city.set('')
    this.notes.set('')
    this.status.set('loading')
    try {
      const loaded = await this.api().loadRecord(this.recordId())
      if (current !== this.latestLoad) return
      this.city.set(loaded.city)
      this.notes.set(loaded.notes)
      this.status.set('ready')
      // The loaded values are the starting point, not an edit (§8). The container waits for them to render.
      this.container().resetDirtyBaseline()
    } catch {
      if (current === this.latestLoad) this.status.set('failed')
    }
  }

  protected readonly save: SubmitHandler = async (data: SubmitData): Promise<SubmitResult | void> => {
    // Without the loaded values there are no fields, and saving would erase the record.
    if (this.status() !== 'ready') {
      return { status: 'blocked', reason: 'The record has not loaded, so it cannot be saved.' }
    }
    return settle(this.api().saveRecord(this.recordId(), data))
  }

  protected readonly confirmClose: CloseStartHandler = () =>
    !this.container().isDirty() || this.confirm()('Discard unsaved changes?')
}
