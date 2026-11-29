import type { FormValues } from '@/components/base/form-container'
import { ApiError } from './submit.js'

export interface RecordData {
  city: string
  notes: string
}

export interface Api {
  saveSettings(values: FormValues): Promise<void>
  saveProfile(values: FormValues): Promise<void>
  createAccount(values: FormValues): Promise<void>
  loadRecord(id: string): Promise<RecordData>
  saveRecord(id: string, values: FormValues): Promise<void>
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
  }
}

export const api: Api = createFakeApi()
