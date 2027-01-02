import { MATCH_FIELDS, STORED_FIELDS, SUMMARY_FIELDS, type Match, type MatchSummary } from '@hell-let-logged/shared'
import type { Database } from '../database.types'
import { columnOf } from './columns'
import { UNIQUE_VIOLATION } from './error-codes'
import type { DatabaseClient } from './session'

/** Every method that reads takes the owner: a member can also read the matches of who shares theirs, without the notes. */
export interface MatchRepository {
  /** The latest match first, as in every list below. */
  summaries: (userId: string) => Promise<MatchSummary[]>
  onDay: (userId: string, date: string) => Promise<MatchSummary[]>
  /** Whole matches, from the one with this number on. */
  full: (userId: string, from?: number) => Promise<Match[]>
  find: (userId: string, number: number) => Promise<Match | null>
  /** False when the user already has a match with that number. */
  add: (match: Match) => Promise<boolean>
  /** False when the new number belongs to another match. */
  replace: (userId: string, number: number, match: Match) => Promise<boolean>
  /** False when there was nothing to remove. */
  remove: (userId: string, number: number) => Promise<boolean>
}

type Row = Database['public']['Tables']['matches']['Insert']

/** Supabase answers with this many rows at most. */
const PAGE = 1000

/** The largest number a match can have. */
const LAST = 2 ** 31 - 1

/** Asks for a page after the other, up to the end. */
async function everyPage<Found>(ask: (from: number, to: number) => PromiseLike<{ data: Found[], error: null } | { data: null, error: Error }>): Promise<Found[]> {
  const found: Found[] = []
  let read = PAGE
  while (read === PAGE) {
    const { data, error } = await ask(found.length, found.length + PAGE - 1)
    if (error) throw error
    found.push(...data)
    read = data.length
  }
  return found
}

export function toRow(match: Match): Row {
  return Object.fromEntries(MATCH_FIELDS.map(field => [columnOf(field), match[field]])) as unknown as Row
}

export function matchRepository(database: DatabaseClient): MatchRepository {
  const select = <Field extends keyof Match>(userId: string, fields: readonly Field[]) =>
    database.from('matches').select(fields.map(columnOf).join(',')).eq('user_id', userId).order('match', { ascending: false })

  async function read<Field extends keyof Match>(
    userId: string, fields: readonly Field[], narrow = (query: ReturnType<typeof select>) => query,
  ): Promise<Pick<Match, Field>[]> {
    const rows = await everyPage((from, to) => narrow(select(userId, fields)).range(from, to).overrideTypes<Record<string, unknown>[], { merge: false }>())
    return rows.map(row => Object.fromEntries(fields.map(field => [field, row[columnOf(field)]])) as Pick<Match, Field>)
  }

  /** The notes come apart: the database gives them to their owner alone. */
  async function whole(userId: string, first: number, last = LAST): Promise<Match[]> {
    const [matches, notes] = await Promise.all([
      read(userId, STORED_FIELDS.map(({ id }) => id), query => query.gte('match', first).lte('match', last)),
      everyPage((from, to) => database.rpc('notes_of', { owner: userId }).gte('match', first).lte('match', last).order('match').range(from, to)),
    ])
    const noteOf = new Map(notes.map(({ match, note }) => [match, note]))
    return matches.map(match => ({ ...match, note: noteOf.get(match.match) ?? null }))
  }

  return {
    summaries: userId => read(userId, SUMMARY_FIELDS),
    onDay: (userId, date) => read(userId, SUMMARY_FIELDS, query => query.eq('date', date)),
    full: (userId, from = 0) => whole(userId, from),
    find: async (userId, number) => (await whole(userId, number, number))[0] ?? null,
    add: async (match) => {
      const { error } = await database.from('matches').insert(toRow(match))
      if (error && error.code !== UNIQUE_VIOLATION) throw error
      return !error
    },
    replace: async (userId, number, match) => {
      const { error } = await database.from('matches').update(toRow(match)).eq('user_id', userId).eq('match', number)
      if (error && error.code !== UNIQUE_VIOLATION) throw error
      return !error
    },
    remove: async (userId, number) => {
      const { data, error } = await database.from('matches').delete().eq('user_id', userId).eq('match', number).select('match')
      if (error) throw error
      return data.length > 0
    },
  }
}
