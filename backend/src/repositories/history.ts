import type { Database } from '../database.types'
import type { History, Move } from '../history'
import { toRow, type MatchRepository } from './matches'
import type { DatabaseClient } from './session'

export interface HistoryRepository {
  /** Of the owner given: a member can also read the data of who shares theirs. */
  read: (userId: string) => Promise<History>
  /** Adds everything or nothing, to the caller's own data, and leaves alone what is already there, apart from the numbers in `moves`. */
  add: (history: History, moves: Move[]) => Promise<void>
}

export function historyRepository(database: DatabaseClient, matches: MatchRepository): HistoryRepository {
  return {
    read: async (userId) => {
      const [allMatches, levels, tags, progress] = await Promise.all([
        matches.full(userId),
        database.from('role_levels').select('role, level, reached_on').eq('user_id', userId),
        database.from('clan_tags').select('tag').eq('user_id', userId),
        database.from('player_progress').select('started_on, hours_played').eq('user_id', userId).maybeSingle(),
      ])
      const error = levels.error ?? tags.error ?? progress.error
      if (error) throw error
      return {
        matches: allMatches,
        roleLevels: (levels.data ?? []).map(row => ({ role: row.role, level: row.level, reachedOn: row.reached_on })),
        clanTags: (tags.data ?? []).map(row => row.tag),
        startedOn: progress.data?.started_on ?? null,
        hoursPlayed: progress.data?.hours_played ?? null,
      }
    },
    add: async ({ matches, roleLevels, clanTags, startedOn, hoursPlayed }, moves) => {
      const { error } = await database.rpc('import_history', {
        moves,
        new_matches: matches.map(toRow),
        new_role_levels: roleLevels.map(({ role, level, reachedOn }) => ({ role, level, reached_on: reachedOn })),
        new_clan_tags: clanTags,
        new_started_on: startedOn,
        new_hours_played: hoursPlayed,
        // The generated types do not know that a function's arguments can be null.
      } as Database['public']['Functions']['import_history']['Args'])
      if (error) throw error
    },
  }
}
