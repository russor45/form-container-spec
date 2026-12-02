import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { Button } from '@/components/ui/button'
import { EditProfilePanel, type Profile } from '@/screens/edit-profile-panel'
import { RecordEditor } from '@/screens/record-editor'
import { SettingsDialog } from '@/screens/settings-dialog'
import { SignUpDialog } from '@/screens/sign-up-dialog'

@Component({
  selector: 'app-root',
  imports: [Button, SettingsDialog, EditProfilePanel, SignUpDialog, RecordEditor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main>
      <h1>FormContainer consumer example</h1>

      <div class="row wrap">
        <button appButton type="button" (click)="settingsOpen.set(true)">Settings</button>
        <button appButton type="button" (click)="profileOpen.set(true)">Edit profile</button>
        <button appButton type="button" (click)="signUpOpen.set(true)">Create account</button>
        <button appButton variant="outline" type="button" (click)="recordOpen.set(true)">Edit</button>
      </div>

      <app-record-editor [open]="recordOpen()" recordId="1" (openChange)="recordOpen.set($event)" />

      <app-settings-dialog [open]="settingsOpen()" (openChange)="settingsOpen.set($event)" />
      <app-edit-profile-panel [open]="profileOpen()" [profile]="profile" (openChange)="profileOpen.set($event)" />
      <app-sign-up-dialog [open]="signUpOpen()" (openChange)="signUpOpen.set($event)" />
    </main>
  `,
})
export class App {
  protected readonly profile: Profile = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }

  protected readonly settingsOpen = signal(false)
  protected readonly profileOpen = signal(false)
  protected readonly signUpOpen = signal(false)
  protected readonly recordOpen = signal(false)
}
