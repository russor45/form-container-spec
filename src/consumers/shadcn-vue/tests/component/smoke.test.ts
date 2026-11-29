import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { createApp, h } from 'vue'
import { FormContainer } from '@/components/base/form-container'
import { Input } from '@/components/ui/input'

it('renders the installed FormContainer as a dialog named by its title', async () => {
  const host = document.body.appendChild(document.createElement('div'))
  const app = createApp({
    render: () =>
      h(
        FormContainer,
        { position: 'center', open: true, title: 'Smoke', onSubmit: () => {} },
        { content: () => h('label', ['Name', h(Input, { name: 'name' })]) },
      ),
  })
  app.mount(host)

  await expect.element(page.getByRole('dialog', { name: 'Smoke' })).toBeInTheDocument()
  app.unmount()
})
