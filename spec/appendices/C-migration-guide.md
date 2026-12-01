## Appendix C: Migration Guide

### Update the Submit Handler (Breaking Change)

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

### Migrating from 0.2.0 to 0.3.0

**Return a `SubmitResult`, never a raw response (breaking change).** A value that is not `undefined`, `null`, or a `SubmitResult` is now reported as an error (spec §6, Result Handling). Earlier, some implementations treated it as success.

```typescript
// Before: the Response could be treated as success, even for a 500
const handleSave = (data) => fetch('/api/users', { method: 'POST', body: JSON.stringify(data) })

// After
const handleSave = async (data) => {
  const response = await fetch('/api/users', { method: 'POST', body: JSON.stringify(data) })
  if (!response.ok) return { status: 'error', errors: { global: ['Saving failed.'] } }
  return { status: 'success' }
}
```

**`onDirtyChange(false)` on opening (breaking change).** If the last notification was `true`, for example because the container closed while dirty, `onDirtyChange(false)` is now sent as soon as the container opens, without waiting for `debounceMs`.

**Position changes while open.** Changing `position` between `inline` and a positioned value now preserves values and state. Remove any workaround that restored them.

**`retry` is now `retryable` (breaking change).** An `error` result no longer carries a function. Set `retryable: true`, and the container submits the form again itself (spec §7, Actions). The old function resent the data captured by the failed submission, so edits made since were lost, and it ran outside the container: nothing was locked, no result was read, and a second click could create a duplicate.

```typescript
// Before
return { status: 'error', errors: { global: ['Offline.'] }, retry: () => save(data) }

// After: pressing retry calls onSubmit again, with the current values
return { status: 'error', errors: { global: ['Offline.'] }, retryable: true }
```

A custom `notifications` slot calls `retry()` from its slot data.

**Submit details (not breaking).** `onSubmit` receives a second argument, `{ submitter }` (spec §6, Submit Details). Handlers that take only `data` keep working. A form that told its submit buttons apart with click handlers or hidden fields can read `submitter` instead.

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
