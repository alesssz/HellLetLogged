import { MATCH_FIELDS, type Match } from './fields'

/** Many matches with the names of the fields written once: a quarter of the size, as Vercel limits an answer to 4.5 MB. */
export interface MatchTable {
  fields: readonly (keyof Match)[]
  rows: Match[keyof Match][][]
}

export function toTable(matches: Match[]): MatchTable {
  return { fields: MATCH_FIELDS, rows: matches.map(match => MATCH_FIELDS.map(field => match[field])) }
}

export function fromTable({ fields, rows }: MatchTable): Match[] {
  return rows.map(row => Object.fromEntries(fields.map((field, index) => [field, row[index]])) as Match)
}
