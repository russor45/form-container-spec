<template>
  <FormContainer
    ref="container" position="inline" title="Edit record"
    class="grid gap-4 rounded-lg border p-4"
    :open="open" :close-on-success="false" :on-submit="save"
    :on-close-start="confirmClose"
    @update:open="emit('update:open', $event)"
  >
    <template #content="{ isDirty }">
      <p v-if="status === 'loading'">Loading…</p>
      <p v-else-if="status === 'failed'" role="alert" class="text-sm text-destructive">
        Could not load the record. Close the editor and try again.
      </p>
      <div v-else class="grid gap-4">
        <div class="grid gap-2">
          <Label :for="`${id}-city`">City</Label>
          <Input :id="`${id}-city`" v-model="record.city" name="city" />
        </div>
        <div class="grid gap-2">
          <Label :for="`${id}-notes`">Notes</Label>
          <Textarea :id="`${id}-notes`" v-model="record.notes" name="notes" />
        </div>
        <p v-if="isDirty" class="text-sm text-muted-foreground">Unsaved changes</p>
      </div>
    </template>
  </FormContainer>
</template>

<script setup lang="ts">
import { nextTick, reactive, ref, useId, useTemplateRef, watch } from 'vue'
import { FormContainer, type FormValues, type SubmitResult } from '@/components/ui/form-container'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { api as defaultApi, type Api, type RecordData } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

const props = withDefaults(
  defineProps<{ open: boolean; recordId: string; api?: Api; confirm?: (message: string) => boolean }>(),
  {
    api: () => defaultApi,
    confirm: (message: string) => window.confirm(message),
  },
)

const emit = defineEmits<{ 'update:open': [open: false] }>()

const id = useId()
const container = useTemplateRef('container')

// These values are held here, not in the DOM, so this component has to reset them (§8).
const record = reactive<RecordData>({ city: '', notes: '' })
const status = ref<'loading' | 'ready' | 'failed'>('loading')
let latestLoad = 0

async function load(): Promise<void> {
  const current = ++latestLoad
  Object.assign(record, { city: '', notes: '' })
  status.value = 'loading'
  try {
    const loaded = await props.api.loadRecord(props.recordId)
    if (current !== latestLoad) return
    Object.assign(record, loaded)
    status.value = 'ready'
    await nextTick()
    // The loaded values are the starting point, not an edit (§8).
    container.value?.resetDirtyBaseline()
  } catch {
    if (current === latestLoad) status.value = 'failed'
  }
}

watch(
  () => [props.open, props.recordId],
  () => {
    if (props.open) void load()
  },
  { immediate: true },
)

async function save(data: FormValues): Promise<SubmitResult | void> {
  // Without the loaded values there are no fields, and saving would erase the record.
  if (status.value !== 'ready') {
    return { status: 'blocked', reason: 'The record has not loaded, so it cannot be saved.' }
  }
  return settle(props.api.saveRecord(props.recordId, data))
}

const confirmClose = (): boolean => !container.value?.isDirty || props.confirm('Discard unsaved changes?')
</script>
