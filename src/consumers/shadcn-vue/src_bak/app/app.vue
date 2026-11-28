<template>
  <div class="p-8 space-y-8">
    <h1 class="text-3xl font-bold mb-6">shadcn-vue Component Showcase</h1>

    <section>
      <h2 class="text-xl font-semibold mb-2">Button</h2>
      <UiButton>Primary Button</UiButton>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Card</h2>
      <UiCard class="max-w-sm p-4">
        <div class="font-bold mb-2">Card Title</div>
        <div>Card content goes here.</div>
      </UiCard>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Checkbox</h2>
      <UiCheckbox v-model="checked" /> <span class="ml-2">Check me</span>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Dialog</h2>
      <UiDialog v-model:open="dialogOpen">
        <template #trigger>
          <UiButton>Open Dialog</UiButton>
        </template>
        <template #default>
          <div class="p-4">Dialog Content</div>
        </template>
      </UiDialog>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Drawer</h2>
      <UiDrawer v-model:open="drawerOpen">
        <template #trigger>
          <UiButton>Open Drawer</UiButton>
        </template>
        <template #default>
          <div class="p-4">Drawer Content</div>
        </template>
      </UiDrawer>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">FormControl & Input</h2>
      <UiForm>
        <UiFormField name="demo-input">
          <UiFormLabel>Demo Input</UiFormLabel>
          <UiInput id="demo-input" v-model="inputValue" placeholder="Type here..." />
          <UiFormMessage />
        </UiFormField>
      </UiForm>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">ScrollArea</h2>
      <UiScrollArea class="h-24 w-64 border">
        <div class="space-y-2">
          <div v-for="n in 10" :key="n">Item {{ n }}</div>
        </div>
      </UiScrollArea>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Sheet</h2>
      <UiSheet v-model:open="sheetOpen">
        <template #trigger>
          <UiButton>Open Sheet</UiButton>
        </template>
        <template #default>
          <div class="p-4">Sheet Content</div>
        </template>
      </UiSheet>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
const checked = ref(false)
const dialogOpen = ref(false)
const drawerOpen = ref(false)
const sheetOpen = ref(false)
const inputValue = ref('')
</script>
