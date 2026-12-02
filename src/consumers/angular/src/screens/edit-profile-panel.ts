import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { FCS_SLOTS, FcsFormContainer, type CloseRequest, type SubmitHandler } from '@/components/base/form-container'
import { Button } from '@/components/ui/button'
import { uniqueId } from '@/components/ui/ids'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

export interface Profile {
  firstName: string
  lastName: string
  email: string
}

@Component({
  selector: 'app-edit-profile-panel',
  imports: [FcsFormContainer, FCS_SLOTS, Button],
  templateUrl: './edit-profile-panel.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditProfilePanel {
  readonly open = input.required<boolean>()
  readonly profile = input.required<Profile>()
  readonly api = input<Api>(defaultApi)
  readonly openChange = output<boolean>()
  readonly closeRequest = output<CloseRequest>()

  protected readonly id = uniqueId('profile')

  protected readonly save: SubmitHandler = (data) => settle(this.api().saveProfile(data))
}
