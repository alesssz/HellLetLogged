import type { Progress } from '@hell-let-logged/shared'
import type { Database } from '../database.types'
import type { DatabaseClient } from './session'

type Arguments = Database['public']['Functions']['save_progress']['Args']

export interface ProgressRepository {
  /** Of the owner given: a member can also read that of who shares theirs. */
  read: (userId: string) => Promise<Progress>
  /** In place of the caller's own. */
  save: (progress: Progress) => Promise<void>
}

/** As the functions of the database take it. */
export const progressArguments = ({ startedOn, hoursPlayed, hoursOn, roleLevels }: Progress) => ({
  new_started_on: startedOn,
  new_hours_played: hoursPlayed,
  new_hours_on: hoursOn,
  new_role_levels: roleLevels.map(({ role, level, reachedOn }) => ({ role, level, reached_on: reachedOn })),
  // The generated types do not know that a function's arguments can be null.
}) as Arguments

export function progressRepository(database: DatabaseClient): ProgressRepository {
  return {
    read: async (userId) => {
      const [levels, hours] = await Promise.all([
        database.from('role_levels').select('role, level, reached_on').eq('user_id', userId),
        database.from('player_progress').select('started_on, hours_played, hours_on').eq('user_id', userId).maybeSingle(),
      ])
      const error = levels.error ?? hours.error
      if (error) throw error
      return {
        startedOn: hours.data?.started_on ?? null,
        hoursPlayed: hours.data?.hours_played ?? null,
        hoursOn: hours.data?.hours_on ?? null,
        roleLevels: (levels.data ?? []).map(row => ({ role: row.role, level: row.level, reachedOn: row.reached_on })),
      }
    },
    save: async (progress) => {
      const { error } = await database.rpc('save_progress', progressArguments(progress))
      if (error) throw error
    },
  }
}
