import type { Match } from '@hell-let-logged/shared'

export interface RoleLevel {
  role: string
  level: number
  reachedOn: string | null
}

/** A match that changes its number. */
export type Move = Record<'from' | 'to', number>

/** Everything the workbook holds that is not calculated: the matches, and the data beside them. */
export interface History {
  matches: Match[]
  roleLevels: RoleLevel[]
  clanTags: string[]
  startedOn: string | null
  hoursPlayed: number | null
}
