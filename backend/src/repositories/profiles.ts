import type { Profile, ProfileChanges } from '@hell-let-logged/shared'
import { UNIQUE_VIOLATION } from './error-codes'
import type { DatabaseClient } from './session'

export interface ProfileRepository {
  find: (id: string) => Promise<Profile | null>
  /** Does nothing when the profile is already there. */
  create: (id: string, name: string) => Promise<void>
  update: (id: string, changes: ProfileChanges) => Promise<Profile>
}

const COLUMNS = 'id, name, is_admin, shares_matches'

interface Row {
  id: string
  name: string
  is_admin: boolean
  shares_matches: boolean
}

function toProfile(row: Row): Profile {
  return { id: row.id, name: row.name, isAdmin: row.is_admin, sharesMatches: row.shares_matches }
}

export function profileRepository(database: DatabaseClient): ProfileRepository {
  return {
    find: async (id) => {
      const { data, error } = await database.from('profiles').select(COLUMNS).eq('id', id).maybeSingle()
      if (error) throw error
      return data && toProfile(data)
    },
    create: async (id, name) => {
      const { error } = await database.from('profiles').insert({ id, name })
      if (error && error.code !== UNIQUE_VIOLATION) throw error
    },
    update: async (id, { name, sharesMatches }) => {
      const { data, error } = await database.from('profiles')
        .update({ name, shares_matches: sharesMatches }).eq('id', id).select(COLUMNS).single()
      if (error) throw error
      return toProfile(data)
    },
  }
}
