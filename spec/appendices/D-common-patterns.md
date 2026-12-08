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

### Several Submit Actions

A form with more than one submit button tells them apart with the `submitter` that `onSubmit` receives (spec §6, Submit Details). The buttons share a `name`, and `submitter` carries the `value` of the one that was activated. Enter in a field activates the first submit button in tree order, here "Save draft", so the safe action comes first. Read the value before the first `await`.

```tsx
const EditPostForm = ({ post, open, onOpenChange, saveDraft, publish }) => {
  const handleSubmit = (data, { submitter }) => {
    const intent = submitter?.value
    return intent === 'publish' ? publish(data) : saveDraft(data)
  }

  return (
    <FormContainer
      position="right"
      title="Edit post"
      open={open}
      onOpenChange={onOpenChange}
      onSubmit={handleSubmit}
      footer={({ isSubmitting, requestClose }) => (
        <>
          <button type="submit" name="intent" value="draft" disabled={isSubmitting}>Save draft</button>
          <button type="submit" name="intent" value="publish" disabled={isSubmitting}>Publish</button>
          <button type="button" onClick={() => requestClose('cancel')}>
            Cancel
          </button>
        </>
      )}
    >
      <FormContainerContent>
        <label>Title <input name="title" defaultValue={post.title} /></label>
      </FormContainerContent>
    </FormContainer>
  )
}
```

With `footerPlacement="outsideForm"`, each submit button also needs `form={formId}` (spec §8.1, Footer Placement).

### Reminding the User to Save

`onDirtyInactivity` is called once the form has had unsaved changes, and no value change, for `dirtyInactivityMs` (spec §8, Dirty Inactivity). This form then shows a reminder inside the container, and hides it when the form becomes clean or closes. The status element is always rendered, so screen readers announce the text when it is inserted.

```tsx
const EditNoteForm = ({ note, open, onOpenChange, saveNote }) => {
  const [showReminder, setShowReminder] = useState(false)

  return (
    <FormContainer
      position="right"
      title="Edit note"
      open={open}
      onOpenChange={onOpenChange}
      onSubmit={saveNote}
      dirtyInactivityMs={5 * 60 * 1000}
      onDirtyInactivity={() => setShowReminder(true)}
      onDirtyChange={(isDirty) => {
        if (!isDirty) setShowReminder(false)
      }}
      onCloseComplete={() => setShowReminder(false)}
    >
      <FormContainerContent>
        <p role="status">
          {showReminder ? 'You have unsaved changes. Save them, or keep editing.' : ''}
        </p>
        <label>Note <textarea name="body" defaultValue={note.body} /></label>
      </FormContainerContent>
    </FormContainer>
  )
}
```

### Loading Values After Opening

An edit form often opens before its values have arrived. This pattern keeps an unfinished load from being saved, and keeps `isDirty` accurate:

1. Pass the record's id as `formKey`, so that switching records while open starts the container over (spec §8, #14). On each opening, and when the record changes, clear the loaded record.
2. Until the values arrive, render no fields, disable the submit button, and return `blocked` from `onSubmit`.
3. Ignore the answer to a load that has been superseded, and show a message if the load fails.
4. Apply the values, then call `resetDirtyBaseline()` (spec §8, Dirty Tracking).

Rendering the fields only after the load also prevents the reset in step 4 from treating something the user typed in the meantime as unchanged.

```tsx
const EditItemForm = ({ itemId, open, onOpenChange, loadItem, saveItem }) => {
  const containerRef = useRef(null)
  const [item, setItem] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    if (!open) return
    let superseded = false
    setItem(null)
    setLoadFailed(false)

    loadItem(itemId).then(
      (loaded) => {
        if (superseded) return
        setItem(loaded)
        // The captured baseline includes the update above, even before it is rendered.
        containerRef.current?.resetDirtyBaseline()
      },
      () => {
        if (!superseded) setLoadFailed(true)
      },
    )

    return () => {
      superseded = true
    }
  }, [open, itemId])

  const handleSubmit = (data) => {
    // Until the new record arrives, `item` can still be the previous one.
    if (item?.id !== itemId) return { status: 'blocked', reason: 'The item has not loaded yet.' }
    return saveItem(itemId, data)
  }

  return (
    <FormContainer
      ref={containerRef}
      position="right"
      title="Edit item"
      formKey={itemId}
      open={open}
      onOpenChange={onOpenChange}
      onSubmit={handleSubmit}
      footer={({ isSubmitting, requestClose }) => (
        <>
          <button type="submit" disabled={item?.id !== itemId || isSubmitting}>Save</button>
          <button type="button" onClick={() => requestClose('cancel')}>
            Cancel
          </button>
        </>
      )}
    >
      <FormContainerContent>
        {loadFailed && <p role="alert">The item could not be loaded.</p>}
        {!loadFailed && item?.id !== itemId && <p>Loading…</p>}
        {item?.id === itemId && <label>Title <input name="title" defaultValue={item.title} /></label>}
      </FormContainerContent>
    </FormContainer>
  )
}
```

### Values Held Outside the Form

Some controls keep their value in script, such as a tag picker, a map or a rich editor, and so does a form that keeps its values in component state. Where the implementation supports custom form values (spec §6, Custom Form Values):

1. Return the values from `getValues`, as plain data. They become the submit `data`, and what dirty tracking compares.
2. Call `notifyValueChange()` after changing a value through code, such as in a button's handler. Typing in a control inside the form is already observed.
3. The values are the consumer's, so reset them before each opening (spec §8, Values Between Openings).

```tsx
const EditTaskForm = ({ open, onOpenChange, savedTask, saveTask }) => {
  const containerRef = useRef(null)
  // A ref is current as soon as it is assigned, so getValues never returns the previous render's values.
  const task = useRef(savedTask)
  const [, render] = useState(0)

  // The values are held here, so reset them on each opening, then capture them as the baseline.
  useEffect(() => {
    if (!open) return
    task.current = savedTask
    render((count) => count + 1)
    containerRef.current?.resetDirtyBaseline()
  }, [open])

  const change = (next) => {
    task.current = next
    containerRef.current?.notifyValueChange()
    render((count) => count + 1)
  }

  return (
    <FormContainer
      ref={containerRef}
      title="Edit task"
      preventCloseWhenDirty
      open={open}
      onOpenChange={onOpenChange}
      getValues={() => task.current}
      onSubmit={(data) => saveTask(data)}
    >
      <FormContainerContent>
        <TagPicker value={task.current.tags} onChange={(tags) => change({ ...task.current, tags })} />
      </FormContainerContent>
    </FormContainer>
  )
}
```

Replacing the object, as above, leaves `savedTask` as it was. Changing a returned object in place is also detected, because the baseline is a copy. Native constraint validation still applies only to the controls in the form.

### Custom Equality

The default comparison treats any difference in the values as a change (spec §8, Dirty Tracking). `valuesEqual` says what counts instead, here ignoring the order and case of tags and the spaces around a title. It also works without `getValues`, and then compares the submit `data`.

```tsx
const sorted = (tags) => JSON.stringify(tags.map((tag) => tag.toLowerCase()).sort())

const sameTask = (baseline, current) =>
  baseline.title.trim() === current.title.trim() && sorted(baseline.tags) === sorted(current.tags)

<FormContainer getValues={() => task.current} valuesEqual={sameTask} onSubmit={saveTask}>
  {/* fields */}
</FormContainer>
```

Keep it pure and cheap: it can run on every value change. It returns `true` for no change, and is used for every comparison with the baseline. If it throws, the values count as changed.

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
