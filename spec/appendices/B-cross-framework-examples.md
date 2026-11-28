## Appendix B: Common Patterns

### Settings Form

```typescript
<FormContainer
  position="center"
  open={showSettings}
  onOpenChange={setShowSettings}
  onSubmit={handleSettingsSubmit}
  closeOnSuccess={true}
  footerPlacement="outsideForm"
>
  <template #header>
    Application Settings
  </template>
  <FormContainerContent>
    <input name="theme" type="select" />
    <input name="language" type="select" />
    <input name="notifications" type="checkbox" />
  </FormContainerContent>
  <template #footer="{ formId }">
    <button type="submit" form={formId}>Save Settings</button>
    <button type="button" onClick={() => setShowSettings(false)}>
      Cancel
    </button>
  </template>
    <button type="submit">Save Settings</button>
    <button type="button" onClick={() => setShowSettings(false)}>
      Cancel
    </button>
  </FormFooter>
</FormContainer>
```

### Responsive User Profile Panel

```typescript
<FormContainer
  position="right"
  mobilePosition="bottom"
  open={showProfile}
  onOpenChange={setShowProfile}
  onSubmit={handleProfileUpdate}
  preventCloseWhenDirty={true}
  onCloseStart={handleUnsavedChanges}
>
  <template #header>
    Edit Profile
  </template>
  <FormContainerContent>
    <input name="firstName" />
    <input name="lastName" />
    <input name="email" type="email" />
    <textarea name="bio" />
  </FormContainerContent>
  <template #footer>
    <button type="submit">Update Profile</button>
    <button type="button" onClick={() => setShowProfile(false)}>
      Cancel
    </button>
  </template>
    <button type="submit">Update Profile</button>
    <button type="button" onClick={() => setShowProfile(false)}>
      Cancel
    </button>
  </FormFooter>
</FormContainer>
```

### Filter Drawer

```typescript
<FormContainer
  position="bottom"
  open={showFilters}
  onOpenChange={setShowFilters}
  onSubmit={handleApplyFilters}
  closeOnSuccess={false}
  lazy={true}
>
  <template #header>
    Filter Results
  </template>
  <FormContainerContent>
    <select name="category">
      <option value="">All Categories</option>
      <option value="electronics">Electronics</option>
      <option value="clothing">Clothing</option>
    </select>
    <input name="minPrice" type="number" placeholder="Min Price" />
    <input name="maxPrice" type="number" placeholder="Max Price" />
  </FormContainerContent>
  <template #footer>
    <button type="submit">Apply Filters</button>
    <button type="button" onClick={handleClearFilters}>
      Clear All
    </button>
  </template>
    <button type="submit">Apply Filters</button>
    <button type="button" onClick={handleClearFilters}>
      Clear All
    </button>
  </FormFooter>
</FormContainer>
```

### Inline Edit Form (Default Header/Footer, Dedicated Content Component)

```typescript
<FormContainer
  position="inline"
  open={isEditing}
  onOpenChange={setIsEditing}
  onSubmit={handleSaveChanges}
  preventCloseWhenDirty={true}
  onCloseStart={confirmDiscardChanges}
>
  {/* No header slot provided: default header will be rendered */}
  <FormContainerContent>
    <input name="title" defaultValue={item.title} />
    <textarea name="description" defaultValue={item.description} />
  </FormContainerContent>
  {/* No footer slot provided: default Save/Cancel buttons will be rendered in correct order */}
</FormContainer>
```

### Quick Action Form

```typescript
<FormContainer
  position="top"
  mobilePosition="bottom"
  open={showQuickAction}
  onOpenChange={setShowQuickAction}
  onSubmit={handleQuickSubmit}
  closeOnSuccess={true}
>
  <template #header>
    Quick Add
  </template>
  <FormContainerContent>
    <input name="name" placeholder="Enter name" autoFocus />
  </FormContainerContent>
  <template #footer>
    <button type="submit">Add</button>
    <button type="button" onClick={() => setShowQuickAction(false)}>
      Cancel
    </button>
  </template>
    <button type="submit">Add</button>
    <button type="button" onClick={() => setShowQuickAction(false)}>
      Cancel
    </button>
  </FormFooter>
</FormContainer>
```
