## Appendix C: Migration Guide

### Update the Submit Handler (Breaking Change)

A native `<form>` passes its submit handler an event. `onSubmit` instead receives the form values as a data object (protocol §6, Submit Data), so existing handlers need to be rewritten. The container cancels the native submission itself, so remove `event.preventDefault()`. A handler left unchanged throws when it calls that method, and the container reports a submission error.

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
