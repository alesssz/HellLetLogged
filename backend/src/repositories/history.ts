import type { History, Move } from '../history'
import type { ClanRepository } from './clans'
import { toRow, type MatchRepository } from './matches'
import { progressArguments, type ProgressRepository } from './progress'
import type { DatabaseClient } from './session'

export interface HistoryRepository {
  /** Of the owner given: a member can also read the data of who shares theirs. */
  read: (userId: string) => Promise<History>
  /** Adds everything or nothing, to the caller's own data, and leaves alone what is already there, apart from the numbers in `moves`. */
  add: (history: History, moves: Move[]) => Promise<void>
}

export function historyRepository(
  database: DatabaseClient, matches: MatchRepository, clans: ClanRepository, progress: ProgressRepository,
): HistoryRepository {
  return {
    read: async (userId) => {
      const [allMatches, clanTags, kept] = await Promise.all([matches.full(userId), clans.tags(userId), progress.read(userId)])
      return { ...kept, matches: allMatches, clanTags }
    },
    add: async ({ matches, clanTags, ...progress }, moves) => {
      const { error } = await database.rpc('import_history', {
        ...progressArguments(progress),
        moves,
        new_matches: matches.map(toRow),
        new_clan_tags: clanTags,
      })
      if (error) throw error
    },
  }
}
