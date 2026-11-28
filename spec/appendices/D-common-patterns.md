## Appendix D: Common Patterns

#### Settings Modal

```typescript
<FormContainer
  position="center"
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

```typescript
<FormContainer
  position="right"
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

```typescript
<FormContainer
  position="bottom"
  open={showFilters}
  onOpenChange={setShowFilters}
  onSubmit={handleFilterSubmit}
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
   
</FormContainer>
```

### Inline Edit Form  with Close Prevention

```typescript
<FormContainer
  position="inline"
  open={isEditing}
  onOpenChange={setIsEditing}
  onSubmit={handleSaveChanges}
  preventCloseWhenDirty={true}
>
  <FormContainerContent>
    <input name="title" defaultValue={item.title} />
    <textarea name="description" defaultValue={item.description} />
  </FormContainerContent>

  <template #footer>
    <button type="submit">Save</button>
    <button type="button" onClick={() => setIsEditing(false)}>
      Cancel
    </button>
  </template>

</FormContainer>
```

### Quick Action Form

```typescript
<FormContainer
  position="top"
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
  
</FormContainer>
```

### Native HTML Form Integration

For consumers needing native form API access:

```typescript
// Pattern for native validation integration
const MyFormContainer = ({ onSubmit }) => {
  const formRef = useRef<HTMLFormElement>(null)
  
  const handleProtocolSubmit = async (data) => {
    // Optional: Use native validation first
    if (!formRef.current?.checkValidity()) {
      return { status: 'error', errors: { /* ... */ } }
    }
    
    return onSubmit(data)
  }
  
  return (
    <FormContainer onSubmit={handleProtocolSubmit}>
      <FormContainerContent>
        <form ref={formRef}>
          {/* Your form fields */}
        </form>
      </FormContainerContent>
    </FormContainer>
  )
}
```