<template>
  <main class="mx-auto flex max-w-3xl flex-col gap-8 p-6">
    <header class="flex flex-col gap-1">
      <h1 class="text-xl font-semibold">Form Container Specification playground</h1>
      <p class="text-sm text-muted-foreground">
        Resize the window below 768px to see positioned containers move to their mobile position.
      </p>
    </header>

    <section class="flex flex-col gap-3" aria-labelledby="positions">
      <h2 id="positions" class="font-semibold">Positions and options</h2>
      <div class="flex flex-wrap gap-4">
        <label class="flex flex-col gap-1 text-sm">Submit outcome
          <select v-model="outcome">
            <option v-for="value in OUTCOMES" :key="value" :value="value">{{ value }}</option>
          </select>
        </label>
        <label class="flex flex-col gap-1 text-sm">Mobile position
          <select v-model="mobileChoice">
            <option value="">default mapping</option>
            <option v-for="value in POSITIONED" :key="value" :value="value">{{ value }}</option>
          </select>
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="outsideForm" type="checkbox"> Footer outside the form
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="remindOn" type="checkbox" @change="reminder = false"> Remind about unsaved changes
        </label>
        <label class="flex flex-col gap-1 text-sm">Remind after (seconds)
          <input
            v-model="remindSeconds" type="number" min="1"
            :disabled="!remindOn"
          >
        </label>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button
          v-for="value in POSITIONS" :key="value" variant="outline"
          @click="openBasic(value)"
        >
          {{ value }}
        </Button>
      </div>
      <FormContainer
        v-model:open="basicOpen" :position="basicPosition" :mobile-position="mobilePosition"
        :footer-placement="outsideForm ? 'outsideForm' : 'insideForm'" :on-submit="slowSubmit"
        :class="basicPosition === 'inline' ? 'rounded-lg border p-4' : ''" title="Edit profile"
        description="Changes are saved to a pretend server." :dirty-inactivity-ms="inactivityMs" @open-change="logClose"
        @close-complete="closed" @dirty-change="basicDirty" @dirty-inactivity="remind"
      >
        <template #content="{ submitResult }">
          <FormContainerContent>
            <p role="status" class="text-sm text-destructive">
              {{ reminder ? 'You have unsaved changes. Save them, or keep editing.' : '' }}
            </p>
            <label class="flex flex-col gap-1 text-sm">Name<input name="name" required value="Ada Lovelace"></label>
            <div class="flex flex-col gap-1 text-sm">
              <label for="email">Email</label>
              <input
                id="email" name="email" type="email"
                :aria-invalid="Boolean(emailError(submitResult))" aria-describedby="email-error"
              >
              <span id="email-error" class="text-destructive">{{ emailError(submitResult) }}</span>
            </div>
            <label class="flex flex-col gap-1 text-sm">Bio <textarea name="bio" rows="4" /></label>
          </FormContainerContent>
        </template>
      </FormContainer>
    </section>

    <section class="flex flex-col gap-3" aria-labelledby="guards">
      <h2 id="guards" class="font-semibold">Guarded close (preventCloseWhenDirty)</h2>
      <div><Button variant="outline" @click="guardedOpen = true">Open guarded panel</Button></div>
      <FormContainer
        v-model:open="guardedOpen" position="right" :on-submit="slowSubmit"
        prevent-close-when-dirty title="Guarded panel" @open-change="logClose"
      >
        <template #content>
          <label class="flex flex-col gap-1 text-sm">Title <input name="title"></label>
        </template>
        <template #footer="{ requestClose, isSubmitting }">
          <Button type="button" variant="ghost" @click="guardedOpen = false">Discard changes</Button>
          <Button type="button" variant="outline" @click="requestClose('cancel')">Cancel</Button>
          <Button type="submit" :aria-disabled="isSubmitting || undefined">Save</Button>
        </template>
      </FormContainer>
    </section>

    <section class="flex flex-col gap-3" aria-labelledby="confirm">
      <h2 id="confirm" class="font-semibold">Confirm before closing (onCloseStart)</h2>
      <div><Button variant="outline" @click="confirmOpen = true">Open confirm dialog</Button></div>
      <FormContainer
        ref="confirmContainer" v-model:open="confirmOpen" position="center"
        :on-submit="slowSubmit" :on-close-start="confirmDiscard" title="Edit item"
      >
        <template #content>
          <label class="flex flex-col gap-1 text-sm">Description <textarea name="description" /></label>
        </template>
      </FormContainer>
    </section>

    <section class="flex flex-col gap-3" aria-labelledby="loaded">
      <h2 id="loaded" class="font-semibold">Values loaded after opening (resetDirtyBaseline)</h2>
      <div><Button variant="outline" @click="openLoaded">Edit record</Button></div>
      <FormContainer
        ref="loadedContainer" v-model:open="loadedOpen" position="bottom"
        :on-submit="slowSubmit" :close-on-success="false" title="Edit record"
      >
        <template #content="{ isDirty }">
          <label class="flex flex-col gap-1 text-sm">City
            <input v-model="record.city" name="city" :placeholder="loading ? 'Loading…' : ''">
          </label>
          <p class="text-sm text-muted-foreground">isDirty: {{ isDirty }}</p>
        </template>
      </FormContainer>
    </section>

    <section class="flex flex-col gap-3" aria-labelledby="held">
      <h2 id="held" class="font-semibold">Values outside the form (getValues, valuesEqual)</h2>
      <p class="text-sm text-muted-foreground">
        The tags live in component state, with no named input. Spaces around the name do not count as a change.
      </p>
      <div><Button variant="outline" @click="openHeld">Edit tags</Button></div>
      <FormContainer
        v-model:open="heldOpen" position="center" title="Edit tags"
        prevent-close-when-dirty
        :get-values="() => ({ name: held.name, tags: held.tags })" :values-equal="heldEqual"
        :on-submit="submitHeld" @open-change="logClose" @dirty-change="(isDirty) => log(`dirtyChange(${isDirty})`)"
      >
        <template #content="{ isDirty }">
          <label class="flex flex-col gap-1 text-sm">Name <input v-model="held.name"></label>
          <ul class="flex flex-wrap gap-2 text-sm" aria-label="Tags">
            <li v-for="(tag, index) in held.tags" :key="tag" class="flex items-center gap-1 rounded bg-muted px-2">
              {{ tag }}
              <button type="button" :aria-label="`Remove ${tag}`" @click="held.tags.splice(index, 1)">×</button>
            </li>
            <li v-if="!held.tags.length" class="text-muted-foreground">No tags</li>
          </ul>
          <div><Button type="button" variant="outline" @click="addSampleTag">Add sample tag</Button></div>
          <p class="text-sm text-muted-foreground">isDirty: {{ isDirty }}</p>
        </template>
        <template #footer="{ requestClose, isSubmitting }">
          <Button type="button" variant="ghost" @click="heldOpen = false">Discard changes</Button>
          <Button type="button" variant="outline" @click="requestClose('cancel')">Cancel</Button>
          <Button type="submit" :aria-disabled="isSubmitting || undefined">Save</Button>
        </template>
      </FormContainer>
    </section>

    <section class="flex flex-col gap-2" aria-labelledby="events">
      <h2 id="events" class="font-semibold">Events</h2>
      <ol class="rounded-md bg-muted p-3 font-mono text-xs">
        <li v-for="(entry, index) in entries" :key="index">{{ entry }}</li>
        <li v-if="!entries.length">No events yet.</li>
      </ol>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef } from 'vue'
import {
  FormContainer,
  FormContainerContent,
  POSITIONS,
  type CloseReason,
  type FormValues,
  type Position,
  type SubmitResult,
} from '../registry/new-york-v4/ui/form-container/index.js'
import { Button } from '../src/components/ui/button/index.js'

const OUTCOMES = ['success', 'error', 'blocked', 'throw'] as const
const POSITIONED = POSITIONS.filter((value) => value !== 'inline')

const outcome = ref<(typeof OUTCOMES)[number]>('success')
const mobileChoice = ref<Position | ''>('')
const outsideForm = ref(false)
const basicOpen = ref(false)
const basicPosition = ref<Position>('center')
const mobilePosition = computed(() =>
  basicPosition.value === 'inline' ? undefined : mobileChoice.value || undefined)

const entries = ref<string[]>([])
const log = (entry: string): void => {
  entries.value = [entry, ...entries.value].slice(0, 12)
}
const logClose = (_: false, details: { reason: CloseReason }): void => log(`openChange(false, ${details.reason})`)

const remindOn = ref(false)
const remindSeconds = ref(3)
const inactivityMs = computed(() => (remindOn.value ? Number(remindSeconds.value) * 1000 : undefined))
const reminder = ref(false)
const remind = (): void => {
  reminder.value = true
  log('dirtyInactivity')
}
const basicDirty = (isDirty: boolean): void => {
  if (!isDirty) reminder.value = false
  log(`dirtyChange(${isDirty})`)
}
const closed = (): void => {
  reminder.value = false
  log('closeComplete')
}

function openBasic(position: Position): void {
  basicPosition.value = position
  basicOpen.value = true
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

async function slowSubmit(data: FormValues): Promise<SubmitResult> {
  log(`onSubmit(${JSON.stringify(data)})`)
  await wait(1500)
  switch (outcome.value) {
    case 'error':
      return {
        status: 'error',
        errors: { fields: { email: 'That address is already taken' }, global: ['The server rejected the change.'] },
        retryable: true,
      }
    case 'blocked':
      return { status: 'blocked', reason: 'You do not have permission to change this profile.' }
    case 'throw':
      throw new Error('This text must never reach the user')
    default:
      return { status: 'success' }
  }
}

const emailError = (result: SubmitResult | null): string | undefined =>
  result?.status === 'error' ? result.errors.fields?.email : undefined

const guardedOpen = ref(false)

const confirmOpen = ref(false)
const confirmContainer = useTemplateRef('confirmContainer')
const confirmDiscard = (): boolean => !confirmContainer.value?.isDirty || window.confirm('Discard changes?')

const loadedOpen = ref(false)
const loading = ref(false)
const record = ref({ city: '' })
const loadedContainer = useTemplateRef('loadedContainer')

async function openLoaded(): Promise<void> {
  record.value = { city: '' }
  loading.value = true
  loadedOpen.value = true
  await wait(800)
  record.value = { city: 'London' }
  loading.value = false
  loadedContainer.value?.resetDirtyBaseline()
}

interface HeldValues extends Record<string, unknown> {
  name: string
  tags: string[]
}

const heldOpen = ref(false)
const held = reactive<HeldValues>({ name: 'Ada', tags: ['design'] })
const SAMPLE_TAGS = ['urgent', 'review', 'backend', 'docs']

function openHeld(): void {
  // The consumer resets the values it holds before each opening (spec §8, Values Between Openings).
  Object.assign(held, { name: 'Ada', tags: ['design'] })
  heldOpen.value = true
}

function addSampleTag(): void {
  const tag = SAMPLE_TAGS.find((candidate) => !held.tags.includes(candidate))
  if (tag) held.tags.push(tag)
}

const heldEqual = (baseline: HeldValues, current: HeldValues): boolean =>
  baseline.name.trim() === current.name.trim()
  && baseline.tags.length === current.tags.length
  && baseline.tags.every((tag, index) => tag === current.tags[index])

/** `data` is typed from `getValues`. */
async function submitHeld(data: HeldValues): Promise<SubmitResult> {
  log(`onSubmit(${JSON.stringify(data)})`)
  await wait(800)
  return { status: 'success' }
}
</script>
