<template>
  <main class="mx-auto grid max-w-xl gap-6 p-6">
    <h1 class="text-2xl font-semibold">FormContainer consumer example</h1>

    <div class="flex flex-wrap gap-2">
      <Button type="button" @click="settingsOpen = true">Settings</Button>
      <Button type="button" @click="profileOpen = true">Edit profile</Button>
      <Button type="button" @click="signUpOpen = true">Create account</Button>
      <Button type="button" @click="projectOpen = true">New project</Button>
      <Button type="button" variant="outline" @click="recordOpen = true">Edit</Button>
    </div>

    <RecordEditor v-model:open="recordOpen" record-id="1" />

    <SettingsDialog v-model:open="settingsOpen" />
    <EditProfilePanel v-model:open="profileOpen" :profile="profile" />
    <SignUpDialog v-model:open="signUpOpen" />
    <NewProjectSheet v-model:open="projectOpen" />
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@/components/ui/button'
import EditProfilePanel from '@/screens/EditProfilePanel.vue'
import NewProjectSheet from '@/screens/NewProjectSheet.vue'
import RecordEditor from '@/screens/RecordEditor.vue'
import SettingsDialog from '@/screens/SettingsDialog.vue'
import SignUpDialog from '@/screens/SignUpDialog.vue'

const profile = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }

const settingsOpen = ref(false)
const profileOpen = ref(false)
const signUpOpen = ref(false)
const recordOpen = ref(false)
const projectOpen = ref(false)
</script>
