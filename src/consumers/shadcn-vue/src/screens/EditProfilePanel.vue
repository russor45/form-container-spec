<template>
  <FormContainer
    position="right" mobile-position="bottom" title="Edit profile"
    prevent-close-when-dirty :open="open" :on-submit="save"
    @update:open="emit('update:open', $event)"
  >
    <template #content>
      <div class="grid gap-4">
        <div class="grid gap-2">
          <Label :for="`${id}-first-name`">First name</Label>
          <Input :id="`${id}-first-name`" name="firstName" :default-value="profile.firstName" />
        </div>
        <div class="grid gap-2">
          <Label :for="`${id}-last-name`">Last name</Label>
          <Input :id="`${id}-last-name`" name="lastName" :default-value="profile.lastName" />
        </div>
        <div class="grid gap-2">
          <Label :for="`${id}-email`">Email</Label>
          <Input
            :id="`${id}-email`" name="email" type="email"
            :default-value="profile.email"
          />
        </div>
        <div class="grid gap-2">
          <Label :for="`${id}-bio`">Bio</Label>
          <Textarea :id="`${id}-bio`" name="bio" />
        </div>
      </div>
    </template>

    <template #footer="{ isSubmitting, requestClose }">
      <!-- Guarded close requests are rejected while there are changes, so offer a way out (§8). -->
      <Button
        type="button" variant="ghost" class="mr-auto"
        @click="emit('update:open', false)"
      >
        Discard changes
      </Button>
      <Button type="button" variant="outline" @click="requestClose('cancel')">Cancel</Button>
      <Button type="submit" :aria-disabled="isSubmitting || undefined">Save</Button>
    </template>
  </FormContainer>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { FormContainer, type FormValues } from '@/components/base/form-container'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

interface Profile {
  firstName: string
  lastName: string
  email: string
}

const props = withDefaults(defineProps<{ open: boolean; profile: Profile; api?: Api }>(), { api: () => defaultApi })

const emit = defineEmits<{ 'update:open': [open: false] }>()

const id = useId()

const save = (data: FormValues) => settle(props.api.saveProfile(data))
</script>
