import type { FormValues } from '@/components/ui/form-container/index.js'
import { ApiError } from './submit.js'

export interface RecordData {
  city: string
  notes: string
}

/** A new project as the server takes it: typed values, not form strings. */
export interface NewProject {
  name: string
  email: string
  seats: number
  plan: 'free' | 'team' | 'enterprise'
  startDate: string
  endDate: string
  terms: true
}

export interface Api {
  saveSettings(values: FormValues): Promise<void>
  saveProfile(values: FormValues): Promise<void>
  createAccount(values: FormValues): Promise<void>
  loadRecord(id: string): Promise<RecordData>
  saveRecord(id: string, values: FormValues): Promise<void>
  createProject(values: NewProject): Promise<void>
}

/** Stands in for a server: every call answers after `latencyMs`. */
export function createFakeApi({ latencyMs = 800 }: { latencyMs?: number } = {}): Api {
  const respond = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, latencyMs))

  return {
    saveSettings: respond,
    saveProfile: respond,
    async createAccount(values) {
      await respond()
      if (values.email === 'taken@example.com') throw new ApiError('That email is already registered.', 'email')
    },
    async loadRecord() {
      await respond()
      return { city: 'London', notes: 'Head office' }
    },
    saveRecord: respond,
    async createProject(values) {
      await respond()
      if (values.name === 'Taken') throw new ApiError('That name is taken.', 'name')
    },
  }
}

export const api: Api = createFakeApi()
