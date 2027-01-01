import { overallOf, placeOf, totalOf, type Match } from '@hell-let-logged/shared'
import { GROUPINGS, groupsOf } from './analysis'
import { CLEAR, ENOUGH } from './comparison'
import { latestOf } from './trends'

/** The matches with a role on a map. */
interface Pair {
  map: string
  role: string
  matches: Match[]
  /** Their K/D. */
  here: number
}

export interface Compared extends Pair {
  /** The K/D of the same role on the other maps. */
  usual: number
  /** That of the latest matches of the pair. */
  latest: number
  /** By more than chance explains. */
  below: boolean
}

export interface LowPair extends Pair {
  kills: number
  deaths: number
}

// Every match has its kills and deaths.
const ratioOf = (matches: Match[]) => overallOf(matches, 'killDeath').value ?? 0

function pairsOf(matches: Match[], mapOf: (match: Match) => string): Pair[] {
  return groupsOf(matches, GROUPINGS.Role).flatMap(([role, played]) => groupsOf(played, mapOf).map(([map, matches]) => ({ map, role, matches, here: ratioOf(matches) })))
}

/** Whether the kills missing from each match, to reach the usual K/D, are clearly more than none. */
function isBelow(matches: Match[], usual: number): boolean {
  const missing = matches.map(({ infantryKills, deaths }) => usual * deaths - infantryKills)
  const average = missing.reduce((total, kills) => total + kills) / missing.length
  const spread = missing.reduce((total, kills) => total + (kills - average) ** 2, 0) / (missing.length - 1)
  return average > CLEAR * Math.sqrt(spread / missing.length)
}

/** The pairs of place and role with enough matches, there and on the other maps, the furthest below the usual K/D first. */
export function compareWithUsual(matches: Match[], all: Match[]): Compared[] {
  return pairsOf(matches, ({ map }) => placeOf(map)).flatMap((pair) => {
    const others = all.filter(({ map, role }) => role === pair.role && placeOf(map) !== pair.map)
    if (Math.min(pair.matches.length, others.length) < ENOUGH) return []
    const usual = ratioOf(others)
    return [{ ...pair, usual, latest: ratioOf(latestOf(pair.matches).latest), below: isBelow(pair.matches, usual) }]
  }).toSorted((a, b) => (a.here - a.usual) - (b.here - b.usual))
}

/** The pairs with a K/D of 1 or less, each time of day apart as in the workbook, the lowest first. */
export function lowPairs(matches: Match[]): LowPair[] {
  return pairsOf(matches, ({ map }) => map)
    .filter(({ here }) => here <= 1)
    .map(pair => ({ ...pair, kills: totalOf(pair.matches, 'infantryKills').value ?? 0, deaths: totalOf(pair.matches, 'deaths').value ?? 0 }))
    .toSorted((a, b) => a.here - b.here)
}
