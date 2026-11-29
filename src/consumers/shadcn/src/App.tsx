import { FormContainer } from '@/components/base/form-container'

export function App() {
  return (
    <main className="mx-auto grid max-w-xl gap-6 p-6">
      <h1 className="text-2xl font-semibold">FormContainer consumer example</h1>
      <FormContainer position="inline" open title="Example" onOpenChange={() => {}} onSubmit={() => {}}>
        <label>Name <input name="name" /></label>
      </FormContainer>
    </main>
  )
}
