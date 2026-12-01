## Appendix C: Migration Guide

*This appendix is informative.*

This guide is for teams that have forms built another way, such as a `<form>` inside a library's dialog, sheet, or drawer, and want to move them to a form container that implements this specification.

The examples use React with ShadCN and Material UI components to illustrate the steps. They are examples only. With another framework or component library the changes are similar, written in that framework's own way: one container replaces your overlay and your `<form>`, your submit handler receives the form values instead of an event, and closing goes through the container so that its guards apply. The names and syntax of properties, events, and slots depend on the implementation you adopt.

### Update the Submit Handler

A native `<form>` passes its submit handler an event. `onSubmit` instead receives the form values as a data object (spec §6, Submit Data), so existing handlers need to be rewritten. The container cancels the native submission itself, so remove `event.preventDefault()`. A handler left unchanged throws when it calls that method, and the container reports a submission error.

```typescript
// Before: receives the submit event
const handleSubmit = async (event) => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(event.currentTarget))
  await save(data)
  setIsOpen(false)
}

// After: receives the data; the container closes on success (closeOnSuccess)
const handleSave = async (data) => {
  await save(data)
}
```

Also remove your own `<form>` element, because the container renders one. Move your action buttons into the `footer` slot, or remove them and use the default footer. A custom cancel button should call `requestClose('cancel')` so that close guards apply.

**Return a `SubmitResult`, not a raw response.** Do not return the value of `fetch`, or of another client call, from `onSubmit`. A value that is not `undefined`, `null`, or a `SubmitResult` is reported as an error (spec §6, Result Handling), even when the request succeeded. Check the response and return a result:

```typescript
// Wrong: resolves to a Response, which is reported as an error
const handleSave = (data) => fetch('/api/users', { method: 'POST', body: JSON.stringify(data) })

// Right
const handleSave = async (data) => {
  const response = await fetch('/api/users', { method: 'POST', body: JSON.stringify(data) })
  if (!response.ok) return { status: 'error', errors: { global: ['Saving failed.'] } }
  return { status: 'success' }
}
```

### From Existing Components

#### ShadCN Components

```typescript
// Before
<Dialog open={isOpen} onOpenChange={setIsOpen}>
  <form onSubmit={handleSubmit}>...</form>
</Dialog>

<Sheet open={isOpen} onOpenChange={setIsOpen} side="right">
  <form onSubmit={handleSubmit}>...</form>
</Sheet>

<Drawer open={isOpen} onOpenChange={setIsOpen}>
  <form onSubmit={handleSubmit}>...</form>
</Drawer>

// After
<FormContainer position="center" open={isOpen} onOpenChange={setIsOpen} onSubmit={handleSave}>
  ...
</FormContainer>

<FormContainer position="right" open={isOpen} onOpenChange={setIsOpen} onSubmit={handleSave}>
  ...
</FormContainer>

<FormContainer position="bottom" open={isOpen} onOpenChange={setIsOpen} onSubmit={handleSave}>
  ...
</FormContainer>
```

#### Material UI Components

```typescript
// Before
<Dialog open={isOpen} onClose={() => setIsOpen(false)}>
  <form onSubmit={handleSubmit}>...</form>
</Dialog>

<Drawer anchor="right" open={isOpen} onClose={() => setIsOpen(false)}>
  <form onSubmit={handleSubmit}>...</form>
</Drawer>

// After
<FormContainer position="center" open={isOpen} onOpenChange={setIsOpen} onSubmit={handleSave}>
  ...
</FormContainer>

<FormContainer position="right" open={isOpen} onOpenChange={setIsOpen} onSubmit={handleSave}>
  ...
</FormContainer>
```
