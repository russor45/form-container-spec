## Appendix B: Implementation Examples

These examples use an illustrative React-style API, in which slots are props and slot data is passed to render functions. The specification does not prescribe this API (spec §11).

### Settings Form

```tsx
<FormContainer
  position="center"
  open={showSettings}
  onOpenChange={setShowSettings}
  onSubmit={handleSettingsSubmit}
  closeOnSuccess={true}
  footerPlacement="outsideForm"
  header={({ titleId }) => <h2 id={titleId}>Application Settings</h2>}
  footer={({ formId, requestClose }) => (
    <>
      <button type="submit" form={formId}>Save Settings</button>
      <button type="button" onClick={() => requestClose('cancel')}>
        Cancel
      </button>
    </>
  )}
>
  <FormContainerContent>
    <label>
      Theme
      <select name="theme">
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
    <label>
      Language
      <select name="language">
        <option value="en">English</option>
        <option value="fr">French</option>
      </select>
    </label>
    <label>
      <input name="notifications" type="checkbox" />
      Notifications
    </label>
  </FormContainerContent>
</FormContainer>
```

### Responsive User Profile Panel

With `preventCloseWhenDirty`, close requests are rejected while there are unsaved changes, so the consumer provides a way to discard them. Setting `open` to `false` bypasses the close guards.

```tsx
<FormContainer
  position="right"
  mobilePosition="bottom"
  open={showProfile}
  onOpenChange={setShowProfile}
  onSubmit={handleProfileUpdate}
  preventCloseWhenDirty={true}
  header={({ titleId }) => <h2 id={titleId}>Edit Profile</h2>}
  footer={({ requestClose }) => (
    <>
      <button type="submit">Update Profile</button>
      <button type="button" onClick={() => requestClose('cancel')}>
        Cancel
      </button>
      <button type="button" onClick={() => setShowProfile(false)}>
        Discard changes
      </button>
    </>
  )}
>
  <FormContainerContent>
    <label>First name <input name="firstName" /></label>
    <label>Last name <input name="lastName" /></label>
    <label>Email <input name="email" type="email" /></label>
    <label>Bio <textarea name="bio" /></label>
  </FormContainerContent>
</FormContainer>
```

### Filter Drawer

`handleClearFilters` changes the values through the implementation's API, or dispatches an `input` event afterwards, so that dirty tracking observes the change (spec §8, Dirty Tracking).

```tsx
<FormContainer
  position="bottom"
  open={showFilters}
  onOpenChange={setShowFilters}
  onSubmit={handleApplyFilters}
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

### Inline Edit Form (Default Header/Footer, Dedicated Content Component)

To ask the user before discarding changes, use `onCloseStart` without `preventCloseWhenDirty`. A dirty form with `preventCloseWhenDirty` rejects the request before `onCloseStart` is called. Here, `containerRef` is the way this illustrative API exposes state to the consumer (spec §7).

```tsx
<FormContainer
  ref={containerRef}
  position="inline"
  title="Edit item"
  formKey={item.id}
  open={isEditing}
  onOpenChange={setIsEditing}
  onSubmit={handleSaveChanges}
  onCloseStart={() =>
    !containerRef.current?.isDirty || window.confirm('Discard changes?')
  }
>
  {/* No header slot provided: default header will be rendered */}
  <FormContainerContent>
    <label>Title <input name="title" defaultValue={item.title} /></label>
    <label>
      Description
      <textarea name="description" defaultValue={item.description} />
    </label>
  </FormContainerContent>
  {/* No footer slot provided: the default submit and cancel buttons are rendered */}
</FormContainer>
```

### Quick Action Form

```tsx
<FormContainer
  position="top"
  mobilePosition="bottom"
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
