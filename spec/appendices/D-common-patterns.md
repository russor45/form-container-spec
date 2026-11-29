## Appendix D: Common Patterns

These examples use the same illustrative React-style API as [Appendix B](B-cross-framework-examples.md).

#### Settings Modal

```tsx
<FormContainer
  position="center"
  title="Settings"
  open={showSettings}
  onOpenChange={setShowSettings}
  onSubmit={handleSettingsSubmit}
>
  <FormContainerContent>
    {/* Form fields go here */}
  </FormContainerContent>
</FormContainer>
```

#### Responsive User Profile Panel

```tsx
<FormContainer
  position="right"
  title="Edit Profile"
  mobilePosition="bottom"
  open={showProfile}
  onOpenChange={setShowProfile}
  onSubmit={handleProfileSubmit}
>
  <FormContainerContent>
    {/* Profile form fields go here */}
  </FormContainerContent>
</FormContainer>
```

#### Filter Drawer with Performance Optimization

```tsx
<FormContainer
  position="bottom"
  open={showFilters}
  onOpenChange={setShowFilters}
  onSubmit={handleFilterSubmit}
  closeOnSuccess={false}
  lazy={true}
  header={({ titleId }) => <h2 id={titleId}>Filter Results</h2>}
  footer={() => (
    <>
      <button type="submit">Apply Filters</button>
      <button type="button" onClick={handleClearFilters}>
        Clear All
      </button>
    </>
  )}
>
  <FormContainerContent>
    <label>
      Category
      <select name="category">
        <option value="">All Categories</option>
        <option value="electronics">Electronics</option>
        <option value="clothing">Clothing</option>
      </select>
    </label>
    <label>Minimum price <input name="minPrice" type="number" /></label>
    <label>Maximum price <input name="maxPrice" type="number" /></label>
  </FormContainerContent>
</FormContainer>
```

### Inline Edit Form with Close Prevention

The custom cancel button calls `requestClose`, so `preventCloseWhenDirty` applies to it. The discard button sets `open` to `false` directly, which bypasses the guard and discards unsaved changes.

```tsx
<FormContainer
  position="inline"
  title="Edit item"
  open={isEditing}
  onOpenChange={setIsEditing}
  onSubmit={handleSaveChanges}
  preventCloseWhenDirty={true}
  footer={({ requestClose }) => (
    <>
      <button type="submit">Save</button>
      <button type="button" onClick={() => requestClose('cancel')}>
        Cancel
      </button>
      <button type="button" onClick={() => setIsEditing(false)}>
        Discard changes
      </button>
    </>
  )}
>
  <FormContainerContent>
    <label>Title <input name="title" defaultValue={item.title} /></label>
    <label>
      Description
      <textarea name="description" defaultValue={item.description} />
    </label>
  </FormContainerContent>
</FormContainer>
```

### Quick Action Form

```tsx
<FormContainer
  position="top"
  open={showQuickAction}
  onOpenChange={setShowQuickAction}
  onSubmit={handleQuickSubmit}
  closeOnSuccess={true}
  header={({ titleId }) => <h2 id={titleId}>Quick Add</h2>}
  footer={({ requestClose }) => (
    <>
      <button type="submit">Add</button>
      <button type="button" onClick={() => requestClose('cancel')}>
        Cancel
      </button>
    </>
  )}
>
  <FormContainerContent>
    <label>Name <input name="name" autoFocus /></label>
  </FormContainerContent>
</FormContainer>
```

### Native Constraint Validation

The container renders the only `<form>` element, so do not nest another form inside it. Put constraint attributes directly on the fields. Unless the implementation sets `novalidate` on its form, the browser checks them before it dispatches `submit`, and `onSubmit` is not called while a field is invalid. Return an `error` result for checks that attributes cannot express.

```tsx
const SignUpForm = ({ open, onOpenChange, createAccount }) => {
  const handleSubmit = async (data) => {
    if (data.password !== data.confirmPassword) {
      return {
        status: 'error',
        errors: { fields: { confirmPassword: 'Passwords do not match' } },
      }
    }

    return createAccount(data)
  }

  return (
    <FormContainer
      position="center"
      title="Sign up"
      open={open}
      onOpenChange={onOpenChange}
      onSubmit={handleSubmit}
    >
      <FormContainerContent>
        <label>Email <input name="email" type="email" required /></label>
        <label>
          Password
          <input name="password" type="password" minLength={8} required />
        </label>
        <label>
          Confirm password
          <input name="confirmPassword" type="password" required />
        </label>
      </FormContainerContent>
    </FormContainer>
  )
}
```
