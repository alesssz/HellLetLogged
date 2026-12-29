import type { Match } from './fields'
import type { ListName } from './lists'

export const WORKBOOK_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** Vercel refuses larger requests. */
export const MAX_WORKBOOK_BYTES = 4_500_000

/** Something to know about a match: `where` is its number, or its row when it has none. */
export interface ImportNote {
  where: string
  message: string
}

export type DatedMatch = Pick<Match, 'match' | 'date'>

export interface SuspiciousDate {
  match: number
  written: string
  /** With day and month swapped, when that puts it back in order. */
  suggested: string | null
  /** The nearest matches whose dates are in order. */
  before: DatedMatch | null
  after: DatedMatch | null
}

export interface MatchDifference {
  match: number
  field: keyof Match
  here: string | number | null
  file: string | number | null
}

/** What an import adds, and what it leaves for the player to look at. */
export interface ImportReport {
  added: number
  alreadyHere: number
  /** The highest number in the file, 0 without matches: the workbook has everything up to there. */
  lastMatch: number
  /** The days of the first and the last match added. */
  period: { from: string, to: string } | null
  /** Not importable: something every match needs is missing or cannot be read. */
  refused: ImportNote[]
  /** Names that are in none of the lists, each with how many matches have it: those are refused too. */
  unlisted: { list: ListName, name: string, matches: number }[]
  corrected: ImportNote[]
  /** Imported as written, though it cannot be right. */
  impossible: ImportNote[]
  suspiciousDates: SuspiciousDate[]
  differences: MatchDifference[]
  /** The data beside the matches: what is added, and what differs. */
  beside: { added: string[], differences: string[] }
}
