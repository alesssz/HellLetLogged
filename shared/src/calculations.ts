import type { Match } from './fields'
import { kindOf, type Lists } from './lists'

export function isWon(result: string): boolean {
  const [own = 0, theirs = 0] = result.split('-').map(Number)
  return own > theirs
}

/** From infantry kills alone, so it can differ from the K/D the game shows. No deaths count as one. */
export function killDeathRatio(infantryKills: number, deaths: number): number {
  return infantryKills / Math.max(deaths, 1)
}

interface Ratio {
  from: (keyof Match)[]
  digits: number
  /** Given the values of `from`, in their order. */
  of: (...values: number[]) => number
}

/** The two values of the game's screen that follow from others on it. */
export const RATIOS = {
  // It counts kills in vehicle twice, inside infantry kills and on their own, and no deaths as one.
  kdRatio: { from: ['infantryKills', 'killsInVehicle', 'deaths'], digits: 2, of: (kills = 0, inVehicle = 0, deaths = 0) => (kills + inVehicle) / Math.max(deaths, 1) },
  accuracy: { from: ['shotsHit', 'shotsFired'], digits: 4, of: (hit = 0, fired = 0) => fired ? Math.min(hit / fired, 1) : 0 },
} satisfies Record<string, Ratio>

export type RatioId = keyof typeof RATIOS

/** A ratio, rounded as on the screen. */
export function ratioFrom(id: RatioId, match: Partial<Match>): number | null {
  const { from, digits, of }: Ratio = RATIOS[id]
  const values = from.map(field => match[field]).filter(value => typeof value === 'number')
  return values.length === from.length ? Number(of(...values).toFixed(digits)) : null
}

export function totalScoreOf({ killScore, attackScore, defenceScore, supportScore }: Partial<Match>): number | null {
  const scores = [killScore, attackScore, defenceScore, supportScore].filter(score => typeof score === 'number')
  return scores.length === 4 ? scores.reduce((total, score) => total + score) : null
}

/** Each life ends with a death, except the one the match interrupts. */
export function matchTimeOf({ deaths, averageLife }: Partial<Match>): number | null {
  return typeof deaths === 'number' && typeof averageLife === 'number' ? (deaths + 1) * averageLife : null
}

/** What efficiency divides by the shots fired. */
export function killsAndVehiclesOf({ infantryKills, vehicleKills }: Match): number | null {
  return vehicleKills === null ? null : infantryKills + vehicleKills
}

/** As the workbook has them: `won` or `lost` is 1, the other empty. What needs a missing value is missing. */
export function calculatedOf(match: Match, roles: Lists['role']) {
  const { shotsFired } = match
  const killed = killsAndVehiclesOf(match)
  const won = isWon(match.result)
  return {
    category: kindOf(roles, match.role) ?? null,
    totalScore: totalScoreOf(match),
    won: won ? 1 : null,
    lost: won ? null : 1,
    efficiency: killed === null || shotsFired === null ? null : shotsFired && killed / shotsFired,
    matchTime: matchTimeOf(match),
  }
}
