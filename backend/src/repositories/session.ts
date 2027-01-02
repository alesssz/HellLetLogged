import { PostgrestClient } from '@supabase/postgrest-js'
import type { Database } from '../database.types'
import { allowlistRepository, type AllowlistRepository } from './allowlist'
import { clanRepository, type ClanRepository } from './clans'
import { historyRepository, type HistoryRepository } from './history'
import { listRepository, type ListRepository } from './lists'
import { matchRepository, type MatchRepository } from './matches'
import { profileRepository, type ProfileRepository } from './profiles'
import { progressRepository, type ProgressRepository } from './progress'

export interface User {
  id: string
  email: string
  isMember: boolean
  isAdmin: boolean
}

/** What one request can reach: everything runs with the user's own token. */
export interface Session {
  /** Null when the token is not valid, or no longer. */
  access: () => Promise<User | null>
  profiles: ProfileRepository
  allowlist: AllowlistRepository
  lists: ListRepository
  matches: MatchRepository
  clans: ClanRepository
  progress: ProgressRepository
  history: HistoryRepository
}

export type Connect = (accessToken: string) => Session

export interface SupabaseConfig {
  url: string
  key: string
}

export type DatabaseClient = PostgrestClient<Database>

export function connectTo({ url, key }: SupabaseConfig): Connect {
  return (accessToken) => {
    const database: DatabaseClient = new PostgrestClient<Database>(`${url}/rest/v1`, {
      headers: { apikey: key, Authorization: `Bearer ${accessToken}` },
    })
    const matches = matchRepository(database)
    const clans = clanRepository(database)
    const progress = progressRepository(database)
    return {
      // Supabase checks signature and expiry of the token before running this,
      // so one call answers both who the user is and whether they can enter.
      access: async () => {
        const { data, error, status } = await database.rpc('my_access')
        if (status === 401) return null
        if (error) throw error
        const [user] = data
        return user ? { id: user.user_id, email: user.email, isMember: user.is_member, isAdmin: user.is_admin } : null
      },
      profiles: profileRepository(database),
      allowlist: allowlistRepository(database),
      lists: listRepository(database),
      matches,
      clans,
      progress,
      history: historyRepository(database, matches, clans, progress),
    }
  }
}
