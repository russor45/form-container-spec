<template>
  <FormContainer
    ref="container" position="center" footer-placement="outsideForm"
    :open="open" :on-submit="save"
    @update:open="emit('update:open', $event)"
  >
    <!-- A custom header renders exactly one heading, with the id that names the dialog (§8.1). -->
    <template #header="{ titleId, requestClose }">
      <div class="flex items-center justify-between gap-4">
        <h2 :id="titleId" class="text-lg font-semibold">Application settings</h2>
        <Button
          type="button" variant="ghost" size="icon"
          aria-label="Close" @click="requestClose('close-button')"
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    </template>

    <template #content>
      <div class="grid gap-4">
        <div class="grid gap-2">
          <Label :for="themeId">Theme</Label>
          <Select name="theme" default-value="light">
            <SelectTrigger :id="themeId" class="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="light">Light</SelectItem>
              <SelectItem value="dark">Dark</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="grid gap-2">
          <Label :for="languageId">Language</Label>
          <Select name="language" default-value="en">
            <SelectTrigger :id="languageId" class="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="fr">French</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="flex items-center gap-2">
          <Checkbox :id="notificationsId" name="notifications" value="on" />
          <Label :for="notificationsId">Notifications</Label>
        </div>
      </div>
    </template>

    <!-- The footer sits outside the form, so its submit button names the form (§8.1). -->
    <template #footer="{ formId, isSubmitting, requestClose }">
      <Button type="button" variant="outline" @click="requestClose('cancel')">Cancel</Button>
      <Button type="submit" :form="formId" :aria-disabled="isSubmitting || undefined">Save</Button>
    </template>
  </FormContainer>
</template>

<script setup lang="ts">
import { X } from '@lucide/vue'
import { computed, useId, useTemplateRef } from 'vue'
import { FormContainer, type FormValues } from '@/components/ui/form-container'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

const props = withDefaults(defineProps<{ open: boolean; api?: Api }>(), { api: () => defaultApi })

const emit = defineEmits<{ 'update:open': [open: false] }>()

const themeId = useId()
const languageId = useId()
const notificationsId = useId()
const container = useTemplateRef('container')

const save = (data: FormValues) => settle(props.api.saveSettings(data))

defineExpose({ isDirty: computed(() => container.value?.isDirty ?? false) })
</script>
