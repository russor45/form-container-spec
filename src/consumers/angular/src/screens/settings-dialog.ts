import { ChangeDetectionStrategy, Component, computed, input, output, viewChild } from '@angular/core'
import { FCS_SLOTS, FcsFormContainer, type CloseRequest, type SubmitHandler } from '@/components/base/form-container'
import { Button } from '@/components/ui/button'
import { uniqueId } from '@/components/ui/ids'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

@Component({
  selector: 'app-settings-dialog',
  imports: [FcsFormContainer, FCS_SLOTS, Button],
  templateUrl: './settings-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsDialog {
  readonly open = input.required<boolean>()
  readonly api = input<Api>(defaultApi)
  /** The container asks to close; the parent applies it by setting `open` to `false`. */
  readonly openChange = output<boolean>()
  readonly closeRequest = output<CloseRequest>()

  protected readonly themeId = uniqueId('theme')
  protected readonly languageId = uniqueId('language')
  protected readonly notificationsId = uniqueId('notifications')
  private readonly container = viewChild.required(FcsFormContainer)

  readonly isDirty = computed(() => this.container().isDirty())

  // An arrow function: the container calls it without a `this`.
  protected readonly save: SubmitHandler = (data) => settle(this.api().saveSettings(data))
}
