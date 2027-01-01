import { usualOf, type Comparable, type Match } from '@hell-let-logged/shared'
import { figureNameOf } from './comparison'

/** The best values to keep, those that matter most first. In the worst, lower is better. */
export const RECORDS = {
  Main: ['infantryKills', 'killStreak', 'killDeath', 'longestKill', 'longestLife', 'totalScore'],
  Combat: ['headshots', 'longestHeadshot', 'officerKills', 'commanderKills', 'victimKills', 'accuracy', 'efficiency', 'averageLife'],
  Weapons: [
    'vehicleKills', 'killsInVehicle', 'roadkills', 'artilleryKills', 'atGunKills', 'grenadeKills', 'mineKills', 'satchelKills', 'meleeKills', 'shotsFired',
    'grenadesThrown',
  ],
  Support: ['squadScore', 'sectorCaptures', 'revives', 'bandagesUsed', 'suppliesDelivered', 'structuresBuilt', 'structuresDestroyed'],
  Worst: ['deaths', 'teamKills', 'nemesisKills'],
} satisfies Record<string, Comparable[]>

export const TO_BEAT: Comparable[] = [...RECORDS.Main, ...RECORDS.Combat, ...RECORDS.Weapons, ...RECORDS.Support]

/** With fewer, a handful of lucky shots would hold the record for ever. */
export const ENOUGH_SHOTS = 50
const OF_SHOTS: Comparable[] = ['accuracy', 'efficiency']

/** What is counted against one player. */
const NAMES: Partial<Record<Comparable, string>> = { victimKills: 'Kills of the same player', nemesisKills: 'Deaths by the same player' }

export const recordNameOf = (id: Comparable) => NAMES[id] ?? figureNameOf(id)

export interface Best {
  value: number
  /** The first to reach it. */
  match: Match
  /** How many others reached it later. */
  equalled: number
  /** The record it beat, if any. */
  before: Best | null
}

export interface Found {
  id: Comparable
  /** Null when the value was never recorded, or always zero. */
  best: Best | null
}

function bestOf(inOrder: Match[], id: Comparable): Best | null {
  let best: Best | null = null
  for (const match of inOrder) {
    const { value } = usualOf([match], id)
    if (!value || (OF_SHOTS.includes(id) && (match.shotsFired ?? 0) < ENOUGH_SHOTS)) continue
    if (!best || value > best.value) best = { value, match, equalled: 0, before: best }
    else if (value === best.value) best.equalled++
  }
  return best
}

export function recordsOf(matches: Match[], ids: Comparable[]): Found[] {
  const inOrder = matches.toSorted((a, b) => a.match - b.match)
  return ids.map(id => ({ id, best: bestOf(inOrder, id) }))
}

/** The records a match took from another and still has. The matches can lack it, or have it as it was. */
export function heldBy(match: Match, matches: Match[]): { id: Comparable, value: number, before: Best }[] {
  return recordsOf([...matches.filter(other => other.match !== match.match), match], TO_BEAT)
    .flatMap(({ id, best }) => best?.before && best.match === match ? [{ id, value: best.value, before: best.before }] : [])
}

/** The page of a match, which leads back to the records. */
export const fromRecords = ({ match }: Match) => `/matches/${match}?from=records`

/** What the longest distances are found by. */
export const DISTANCES_BY = ['Role', 'Party', 'Map'] as const
export type DistanceGrouping = typeof DISTANCES_BY[number]

/** How many metres go together. */
const BAND = 100

/** How many matches have each band of distances, the first for zero alone. */
export function spreadOf(matches: Match[], id: 'longestKill' | 'longestHeadshot'): number[] {
  const bands = matches.map(match => match[id]).filter(distance => distance !== null).map(distance => Math.ceil(distance / BAND))
  return Array.from({ length: Math.max(...bands, 0) + 1 }, (_, band) => bands.filter(other => other === band).length)
}

export const bandOf = (band: number) => band ? `${(band - 1) * BAND + 1}–${band * BAND} m` : '0 m'
