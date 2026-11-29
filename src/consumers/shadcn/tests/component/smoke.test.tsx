import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { FormContainer } from '@/components/base/form-container'
import { Input } from '@/components/ui/input'

it('renders the installed FormContainer as a dialog named by its title', async () => {
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  root.render(
    <FormContainer position="center" open title="Smoke" onOpenChange={() => {}} onSubmit={() => {}}>
      <label>
        Name
        <Input name="name" />
      </label>
    </FormContainer>,
  )

  await expect.element(page.getByRole('dialog', { name: 'Smoke' })).toBeInTheDocument()
  root.unmount()
})
