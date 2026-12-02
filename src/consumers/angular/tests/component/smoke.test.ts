import { Component } from '@angular/core'
import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { FCS_SLOTS, FcsFormContainer, type SubmitHandler } from '@/components/base/form-container'
import { mountScreen } from './harness.js'

@Component({
  selector: 'smoke-host',
  imports: [FcsFormContainer, FCS_SLOTS],
  template: `
    <fcs-form-container position="center" title="Smoke" [open]="true" [submitHandler]="submit">
      <ng-template fcsContent><label>Name <input name="name" /></label></ng-template>
    </fcs-form-container>
  `,
})
class Smoke {
  readonly submit: SubmitHandler = () => undefined
}

it('renders the installed FormContainer as a dialog named by its title', async () => {
  await mountScreen(Smoke, {})

  await expect.element(page.getByRole('dialog', { name: 'Smoke' })).toBeInTheDocument()
})
