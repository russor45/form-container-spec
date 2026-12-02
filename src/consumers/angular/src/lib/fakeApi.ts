import type { SubmitData } from '@/components/base/form-container'
import { ApiError } from './submit'

export interface RecordData {
  city: string
  notes: string
}

export interface Api {
  saveSettings(values: SubmitData): Promise<void>
  saveProfile(values: SubmitData): Promise<void>
  createAccount(values: SubmitData): Promise<void>
  loadRecord(id: string): Promise<RecordData>
  saveRecord(id: string, values: SubmitData): Promise<void>
}

/** Stands in for a server: every call answers after `latencyMs`. */
export function createFakeApi({ latencyMs = 800 }: { latencyMs?: number } = {}): Api {
  const respond = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, latencyMs))

  return {
    saveSettings: respond,
    saveProfile: respond,
    async createAccount(values) {
      await respond()
      if (values['email'] === 'taken@example.com') throw new ApiError('That email is already registered.', 'email')
    },
    async loadRecord() {
      await respond()
      return { city: 'London', notes: 'Head office' }
    },
    saveRecord: respond,
  }
}

export const api: Api = createFakeApi()
