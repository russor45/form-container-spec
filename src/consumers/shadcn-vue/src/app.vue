<template>
  <div class="p-8 space-y-8">
    <h1 class="text-3xl font-bold mb-6">shadcn-vue Component Showcase</h1>

    <section>
      <h2 class="text-xl font-semibold mb-2">Button</h2>
      <Button>Primary Button</Button>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Card</h2>
      <Card class="max-w-sm p-4">
        <div class="font-bold mb-2">Card Title</div>
        <div>Card content goes here.</div>
      </Card>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Checkbox</h2>
      <Checkbox v-model="checked" /> <span class="ml-2">Check me</span>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Dialog</h2>
      <Dialog v-model:open="dialogOpen">
        <template #trigger>
          <Button>Open Dialog</Button>
        </template>
        <template #default>
          <div class="p-4">Dialog Content</div>
        </template>
      </Dialog>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Drawer</h2>
      <Drawer v-model:open="drawerOpen">
        <template #trigger>
          <Button>Open Drawer</Button>
        </template>
        <template #default>
          <div class="p-4">Drawer Content</div>
        </template>
      </Drawer>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">FormControl & Input</h2>
      <UiForm>
        <UiFormField name="demo-input">
          <UiFormLabel>Demo Input</UiFormLabel>
          <Input id="demo-input" v-model="inputValue" placeholder="Type here..." />
          <UiFormMessage />
        </UiFormField>
      </UiForm>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">ScrollArea</h2>
      <ScrollArea class="h-24 w-64 border">
        <div class="space-y-2">
          <div v-for="n in 10" :key="n">Item {{ n }}</div>
        </div>
      </ScrollArea>
    </section>

    <section>
      <h2 class="text-xl font-semibold mb-2">Sheet</h2>
      <Sheet v-model:open="sheetOpen">
        <template #trigger>
          <Button>Open Sheet</Button>
        </template>
        <template #default>
          <div class="p-4">Sheet Content</div>
        </template>
      </Sheet>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Button from './app/components/ui/button/Button.vue'
import Card from './app/components/ui/card/Card.vue'
import Checkbox from './app/components/ui/checkbox/Checkbox.vue'
import Dialog from './app/components/ui/dialog/Dialog.vue'
import Drawer from './app/components/ui/drawer/Drawer.vue'
import FormControl from './app/components/ui/form/FormControl.vue'
import Input from './app/components/ui/input/Input.vue'
import Label from './app/components/ui/label/Label.vue'
import ScrollArea from './app/components/ui/scroll-area/ScrollArea.vue'
import Sheet from './app/components/ui/sheet/Sheet.vue'

const checked = ref(false)
const dialogOpen = ref(false)
const drawerOpen = ref(false)
const sheetOpen = ref(false)
const inputValue = ref('')
</script>
