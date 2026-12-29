import type { AllowlistEntry } from '@hell-let-logged/shared'
import { UNIQUE_VIOLATION } from './error-codes'
import type { DatabaseClient } from './session'

export interface AllowlistRepository {
  list: () => Promise<AllowlistEntry[]>
  /** False when the email was already there. */
  add: (email: string) => Promise<boolean>
  /** False when there was nothing to remove. */
  remove: (email: string) => Promise<boolean>
}

export function allowlistRepository(database: DatabaseClient): AllowlistRepository {
  return {
    list: async () => {
      const { data, error } = await database.from('allowlist').select('email, created_at').order('email')
      if (error) throw error
      return data.map(row => ({ email: row.email, createdAt: row.created_at }))
    },
    add: async (email) => {
      const { error } = await database.from('allowlist').insert({ email })
      if (error && error.code !== UNIQUE_VIOLATION) throw error
      return !error
    },
    remove: async (email) => {
      const { data, error } = await database.from('allowlist').delete().eq('email', email).select('email')
      if (error) throw error
      return data.length > 0
    },
  }
}
