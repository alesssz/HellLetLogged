import { isWon, killDeathRatio, killsAndVehiclesOf, matchTimeOf, totalScoreOf } from './calculations'
import type { Match, StoredField } from './fields'

/** Percentages and ratios are left out: those of a group come from its totals. */
type Amount = Extract<StoredField, { type: 'count' | 'distance' | 'duration' }>['id']

const CALCULATED = {
  won: ({ result }) => Number(isWon(result)),
  lives: ({ deaths }) => deaths + 1,
  killsAndVehicles: killsAndVehiclesOf,
  totalScore: totalScoreOf,
  matchTime: matchTimeOf,
  attackAndDefenceScore: ({ attackScore, defenceScore }) => attackScore === null || defenceScore === null ? null : attackScore + defenceScore,
} satisfies Record<string, (match: Match) => number | null>

/** What can be added up over a group of matches. */
export type Measure = Exclude<Amount, 'averageLife'> | keyof typeof CALCULATED

export interface Figure {
  /** Null when no match has what it needs. */
  value: number | null
  /** How many matches it covers. */
  matches: number
}

const divide = (part: number, whole: number) => whole ? part / whole : null

const OVERALL = {
  killDeath: { part: 'infantryKills', whole: 'deaths', ratio: killDeathRatio },
  accuracy: { part: 'shotsHit', whole: 'shotsFired', ratio: divide },
  efficiency: { part: 'killsAndVehicles', whole: 'shotsFired', ratio: divide },
  averageLife: { part: 'matchTime', whole: 'lives', ratio: divide },
  attackShare: { part: 'attackScore', whole: 'attackAndDefenceScore', ratio: divide },
  squadShare: { part: 'totalScore', whole: 'squadScore', ratio: divide },
} satisfies Record<string, { part: Measure, whole: Measure, ratio: (part: number, whole: number) => number | null }>

export type OverallId = keyof typeof OVERALL

function valueOf(match: Match, measure: Measure): number | null {
  return measure in CALCULATED ? CALCULATED[measure as keyof typeof CALCULATED](match) : match[measure as Amount]
}

export function totalOf(matches: Match[], measure: Measure): Figure {
  const values = matches.map(match => valueOf(match, measure)).filter(value => value !== null)
  return { value: values.length ? values.reduce((total, value) => total + value) : null, matches: values.length }
}

export function averageOf(matches: Match[], measure: Measure): Figure {
  const { value, matches: covered } = totalOf(matches, measure)
  return { value: value === null ? null : value / covered, matches: covered }
}

/** What a group of matches has a usual value of. */
export type Comparable = Measure | OverallId

/** A ratio of the whole group, from the matches that have both its values. */
export function overallOf(matches: Match[], id: OverallId): Figure {
  const { part, whole, ratio } = OVERALL[id]
  const complete = matches.filter(match => valueOf(match, part) !== null && valueOf(match, whole) !== null)
  const [parts, wholes] = [totalOf(complete, part).value, totalOf(complete, whole).value]
  return { value: parts === null || wholes === null ? null : ratio(parts, wholes), matches: complete.length }
}

/** The ratio of the group where there is one, and the average of everything else. */
export function usualOf(matches: Match[], id: Comparable): Figure {
  return id in OVERALL ? overallOf(matches, id as OverallId) : averageOf(matches, id as Measure)
}
