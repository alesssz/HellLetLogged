import type { Match, Progress } from '@hell-let-logged/shared'

/** A match that changes its number. */
export type Move = Record<'from' | 'to', number>

/** Everything the workbook holds that is not calculated: the matches, and the data beside them. */
export interface History extends Progress {
  matches: Match[]
  clanTags: string[]
}
