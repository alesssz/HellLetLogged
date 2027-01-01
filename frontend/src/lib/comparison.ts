import { usualOf, type Comparable, type ListName, type Match } from '@hell-let-logged/shared'
import type { Field } from './draft'
import { screenNameOf, typeOf } from './format'

/** What a match can share with those it is compared with. */
export const CRITERIA = ['map', 'type', 'role', 'party'] as const satisfies ListName[]
export type Criterion = typeof CRITERIA[number]

/** In the order they are left out, when too few matches share them all. */
const LESS_IMPORTANT: Criterion[] = ['party', 'type', 'map']
/** An average of fewer matches says little. */
export const ENOUGH = 10
/** How many times its margin of error a difference has to be, to be told from chance. */
export const CLEAR = 2
/** With fewer, no value can be told unusual. */
export const FEW = 5
/** How many of the others, out of one, an unusual value is beyond. */
const UNUSUAL = 0.85

const LOWER_IS_BETTER: Comparable[] = ['deaths', 'artilleryDeaths', 'nemesisKills', 'teamKills', 'meleeDeaths', 'timesGivenUp']
const NEITHER: Comparable[] = [
  'killsInVehicle', 'shotsFired', 'shotsHit', 'grenadesThrown', 'timesRevived', 'bandagesUsed', 'munitionsSpent', 'fuelSpent', 'manpowerSpent', 'abilitiesUsed',
  'timesBandaged', 'deploysAtBase', 'deploysAtGarrison', 'deploysAtOutpost', 'deploysAtAirhead', 'deploysAtHalfTrack', 'squadScore', 'attackShare',
]

/** What can stand out, the most important first. */
const IMPORTANT = [
  'killDeath', 'infantryKills', 'deaths', 'headshots', 'longestKill', 'longestHeadshot', 'accuracy', 'killStreak', 'longestLife', 'averageLife', 'vehicleKills',
  'sectorCaptures', 'revives', 'structuresDestroyed', 'outpostsDestroyed', 'garrisonsDestroyed', 'killScore', 'attackScore', 'defenceScore', 'supportScore', 'totalScore',
] as const satisfies Comparable[]

type Side = 'higher' | 'lower'
export type Tone = 'better' | 'worse'

export interface Comparison {
  value: number
  usual: number
  /** The side of the usual value this one is on. */
  side: Side
  /** How many of the others it is higher, or lower, than. */
  beyond: number
  /** How many others have the value. */
  matches: number
  unusual: boolean
  tone: Tone | null
}

export type Highlight = Comparison & { id: typeof IMPORTANT[number] }

export function similarTo(match: Match, matches: Match[], same: Criterion[]): Match[] {
  return matches.filter(other => other.match !== match.match && same.every(field => other[field] === match[field]))
}

export function usualCriteria(match: Match, matches: Match[]): Criterion[] {
  const attempts = [0, 1, 2].map(count => CRITERIA.filter(criterion => !LESS_IMPORTANT.slice(0, count).includes(criterion)))
  return attempts.find(same => similarTo(match, matches, same).length >= ENOUGH) ?? ['role']
}

/** The game's own K/D is never compared, nor what only describes a match. */
export function comparableOf(field: Field): Comparable | null {
  const described = ['match', 'level', 'matchTime'].includes(field)
  return !described && ['count', 'distance', 'duration', 'percent'].includes(typeOf(field) ?? '') ? field as Comparable : null
}

/** How a figure is written. */
export const fieldOf = (id: Comparable) => (id === 'killDeath' ? 'kdRatio' : id) as Field

export const figureNameOf = (id: Comparable) => id === 'killDeath' ? 'K/D' : screenNameOf(fieldOf(id))

/** Null for what is neither good nor bad. */
export function toneOf(id: Comparable, side: Side): Tone | null {
  if (NEITHER.includes(id)) return null
  return LOWER_IS_BETTER.includes(id) === (side === 'lower') ? 'better' : 'worse'
}

export function compare(match: Match, others: Match[], id: Comparable): Comparison | null {
  const { value } = usualOf([match], id)
  const { value: usual, matches } = usualOf(others, id)
  if (value === null || usual === null) return null
  const side = value < usual ? 'lower' : 'higher'
  const beyond = others.filter((other) => {
    const { value: theirs } = usualOf([other], id)
    return theirs !== null && (side === 'lower' ? value < theirs : value > theirs)
  }).length
  return {
    value, usual, side, beyond, matches,
    unusual: matches >= FEW && beyond / matches >= UNUSUAL,
    tone: toneOf(id, side),
  }
}

export function highlights(match: Match, others: Match[]): Record<Tone, Highlight[]> {
  const found = IMPORTANT.flatMap((id) => {
    const comparison = compare(match, others, id)
    return comparison?.unusual ? [{ id, ...comparison }] : []
  }).toSorted((a, b) => b.beyond / b.matches - a.beyond / a.matches)
  const toned = (tone: Tone) => found.filter(highlight => highlight.tone === tone).slice(0, 3)
  return { better: toned('better'), worse: toned('worse') }
}
