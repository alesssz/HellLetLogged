import { totalOf, usualOf, type Comparable, type Match, type Measure } from '@hell-let-logged/shared'
import { comparableOf, ENOUGH, fieldOf } from './comparison'
import type { Field } from './draft'
import { formatAverage, formatNumber, formatPeriod, typeOf } from './format'

/** What the matches can be split by. */
export const GROUPINGS = {
  Party: ({ party }) => party,
  Role: ({ role }) => role,
  Year: ({ date }) => date.slice(0, 4),
  Month: ({ date }) => date.slice(0, 7),
} satisfies Record<string, (match: Match) => string>

export type MatchGroup = [name: string, matches: Match[]]

/** What the matches are broken down by, and the word for many of each. */
export const BREAKDOWNS = { role: 'roles', map: 'maps', party: 'parties', type: 'types', server: 'servers' }

export type Breakdown = keyof typeof BREAKDOWNS

/** The most played first. */
export function groupsOf(matches: Match[], nameOf: (match: Match) => string): MatchGroup[] {
  return [...Map.groupBy(matches, nameOf)].toSorted(([a, first], [b, second]) => second.length - first.length || a.localeCompare(b))
}

/** Every month from the first played to the last, with its matches if any. */
export function monthsOf(matches: Match[]): MatchGroup[] {
  const played = Map.groupBy(matches, GROUPINGS.Month)
  const names = [...played.keys()].toSorted()
  const months: MatchGroup[] = []
  for (let month = names[0] ?? '', last = names.at(-1) ?? ''; month && month <= last;) {
    months.push([month, played.get(month) ?? []])
    const [year, number] = month.split('-').map(Number)
    month = new Date(Date.UTC(year ?? 0, number ?? 0)).toISOString().slice(0, 7)
  }
  return months
}

/** The year below its first month, or each month when they are few. The first year needs room before the next. */
export function labelOfMonth(months: string[], index: number): string | null {
  const month = months[index] ?? ''
  if (months.length <= 12) return formatPeriod(month).slice(0, 3)
  return month.endsWith('-01') || (!index && month.slice(5) < '07') ? month.slice(0, 4) : null
}

const COUNTS = [1, 2, 5, 10, 20, 25, 50, 100]

/** The lines of a chart, a few round steps from its lowest value to its highest. */
export function scaleOf(highest: number, lowest = 0, steps = COUNTS): number[] {
  const step = steps.find(step => (highest - lowest) / step <= 5) ?? steps.at(-1) ?? 1
  const first = Math.floor(lowest / step)
  return Array.from({ length: Math.max(Math.ceil(highest / step) - first + 1, 2) }, (_, line) => (first + line) * step)
}

export function daysOf(matches: Match[]): number {
  return new Set(matches.map(({ date }) => date)).size
}

/** What groups are compared by. Null is the number of matches. */
export const FIGURES = {
  'Matches': null,
  'Won': 'won',
  'K/D': 'killDeath',
  'Kills': 'infantryKills',
  'Deaths': 'deaths',
  'Headshots': 'headshots',
  'Vehicles': 'vehicleKills',
  'Captures': 'sectorCaptures',
  'Shots fired': 'shotsFired',
  'Accuracy': 'accuracy',
  'Efficiency': 'efficiency',
  'Average life': 'averageLife',
  'Revives': 'revives',
  'Structures built': 'structuresBuilt',
  'Structures destroyed': 'structuresDestroyed',
  'Garrisons destroyed': 'garrisonsDestroyed',
  'Score': 'totalScore',
  'Squad score': 'squadScore',
} satisfies Record<string, Comparable | null>

export type FigureName = keyof typeof FIGURES

/** In order of a figure, those without it last. An average of a few matches says little, so their groups are kept apart. */
export function ranked(groups: MatchGroup[], figure: FigureName, lowestFirst: boolean): Record<'enough' | 'few', MatchGroup[]> {
  const id = FIGURES[figure]
  const last = lowestFirst ? Infinity : -Infinity
  const order = groups
    .map(group => ({ group, value: id ? usualOf(group[1], id).value ?? last : group[1].length }))
    .toSorted((a, b) => a.value === b.value ? 0 : (a.value < b.value) === lowestFirst ? -1 : 1)
    .map(({ group }) => group)
  const enough = ([, { length }]: MatchGroup) => !id || length >= ENOUGH
  return { enough: order.filter(enough), few: order.filter(group => !enough(group)) }
}

/** The decimals of what is a part of a whole, and is not on the game's screen. */
const SHARES: Partial<Record<Comparable, number>> = { won: 0, attackShare: 0, squadShare: 1 }

export function formatComparable(id: Comparable, value: number | null): string {
  if (value === null) return '–'
  const decimals = SHARES[id]
  return decimals === undefined ? formatAverage(fieldOf(id), value) : `${(100 * value).toFixed(decimals)}%`
}

export const formatUsual = (matches: Match[], id: Comparable) => formatComparable(id, usualOf(matches, id).value)

export function formatFigure(matches: Match[], figure: FigureName): string {
  const id = FIGURES[figure]
  return id ? formatUsual(matches, id) : formatNumber(matches.length)
}

/** Counts of the best, or of one player, in a match: added up they say nothing. */
const NOT_ADDED: Comparable[] = ['killStreak', 'nemesisKills', 'victimKills']

/** Null for what does not add up. */
export function formatTotal(matches: Match[], id: Comparable): string | null {
  const time = id === 'matchTime'
  if (!time && (typeOf(fieldOf(id)) !== 'count' || NOT_ADDED.includes(id))) return null
  const { value } = totalOf(matches, id as Measure)
  if (value === null) return '–'
  return time ? `${formatNumber(Math.round(value / 3600))} h` : formatNumber(value)
}

/** What a group of matches has of these fields, with the ratios the app calculates. */
export function figuresIn(fields: Field[]): Comparable[] {
  return fields.flatMap((field): Comparable[] => {
    if (field === 'kdRatio') return ['killDeath', 'efficiency']
    if (field === 'totalScore') return ['totalScore', 'matchTime']
    const id = comparableOf(field)
    return id ? [id] : []
  })
}
