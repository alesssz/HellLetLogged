import { usualOf, type Comparable, type Figure, type Match } from '@hell-let-logged/shared'
import { FIGURES, formatComparable, scaleOf, type MatchGroup } from './analysis'
import { ENOUGH, fieldOf, toneOf, type Tone } from './comparison'
import { formatNumber, typeOf } from './format'

const CHARTED = {
  ...FIGURES,
  'Share of squad score': 'squadShare',
  'Score from attack': 'attackShare',
  'Kill streak': 'killStreak',
  'Longest life': 'longestLife',
  'Shortest life': 'shortestLife',
  'Longest kill': 'longestKill',
  'Longest headshot': 'longestHeadshot',
  'Team kills': 'teamKills',
  'Outposts destroyed': 'outpostsDestroyed',
} satisfies Record<string, Comparable | null>

export type ChartName = keyof typeof CHARTED

/** Every figure the workbook follows over time, the most important first. */
export const CHARTS: ChartName[] = [
  'Won', 'Score', 'K/D', 'Kills', 'Deaths', 'Accuracy', 'Efficiency', 'Average life',
  'Share of squad score', 'Score from attack', 'Matches', 'Kill streak', 'Shots fired', 'Longest life', 'Shortest life', 'Longest kill', 'Longest headshot',
  'Vehicles', 'Team kills', 'Captures', 'Structures destroyed', 'Garrisons destroyed', 'Outposts destroyed',
]
/** In a single match they say nothing. */
export const OF_MONTHS: ChartName[] = ['Won', 'Matches']

/** How many matches fit a chart, one by one. */
export const LATEST = 50

export const comparableOfChart = (chart: ChartName): Comparable | null => CHARTED[chart]

/** What a chart shows of a group. In the chart of the matches every month weighs the same. */
export function figureOf(matches: Match[], chart: ChartName): Figure {
  const id = comparableOfChart(chart)
  return id ? usualOf(matches, id) : { value: matches.length, matches: 1 }
}

export function formatChart(chart: ChartName, value: number | null): string {
  const id = comparableOfChart(chart)
  return id ? formatComparable(id, value) : formatNumber(Math.round(value ?? 0))
}

const numbered = (matches: Match[]) => matches.toSorted((a, b) => a.match - b.match)

/** Each on its own, as a group. */
export function latestMatches(matches: Match[]): MatchGroup[] {
  return numbered(matches).slice(-LATEST).map(match => [String(match.match), [match]])
}

/** The latest matches beside all those before, which are none when too few to compare with. */
export function latestOf(matches: Match[]): Record<'latest' | 'before', Match[]> {
  const all = numbered(matches)
  const before = all.slice(0, -ENOUGH)
  return { latest: all.slice(-ENOUGH), before: before.length < ENOUGH ? [] : before }
}

interface End { index: number, value: number }
export interface Trend {
  from: End
  to: End
  /** Whether it stands out from the changes between one value and the next. */
  clear: boolean
}

/** The straight line closest to the values, each weighing as much as the matches it covers. */
export function trendOf(figures: Figure[]): Trend | null {
  const points = figures.flatMap(({ value, matches }, index) => value === null ? [] : [{ index, value, matches }])
  const [first, last] = [points[0], points.at(-1)]
  if (!first || !last || points.length < 3) return null
  type Point = typeof first
  const sum = (of: (point: Point) => number) => points.reduce((total, point) => total + point.matches * of(point), 0)
  const all = sum(() => 1)
  const middle = { index: sum(({ index }) => index) / all, value: sum(({ value }) => value) / all }
  const spread = sum(({ index }) => (index - middle.index) ** 2)
  const slope = sum(({ index, value }) => (index - middle.index) * (value - middle.value)) / spread
  const line = (index: number) => middle.value + slope * (index - middle.index)
  const error = Math.sqrt(sum(({ index, value }) => (value - line(index)) ** 2) / (points.length - 2) / spread)
  const end = ({ index }: Point) => ({ index, value: Math.max(0, line(index)) })
  // Twice its error is the usual threshold for telling a slope from chance.
  return { from: end(first), to: end(last), clear: Math.abs(slope) > 2 * error }
}

export function toneOfTrend(chart: ChartName, { from, to, clear }: Trend): Tone | null {
  const id = comparableOfChart(chart)
  return clear && id ? toneOf(id, to.value > from.value ? 'higher' : 'lower') : null
}

const DECIMALS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]
const SECONDS = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800]

/** The lines of a chart with these values. Bars are measured from zero, while a line would be flattened by it. */
export function linesOf(chart: ChartName, values: number[]): number[] {
  const id = comparableOfChart(chart)
  return id ? scaleOf(Math.max(...values), Math.min(...values), typeOf(fieldOf(id)) === 'duration' ? SECONDS : DECIMALS) : scaleOf(Math.max(...values))
}

/** Where a value is in a chart, out of a hundred from its left and its top. */
export const xOf = (index: number, count: number) => 100 * (index + 0.5) / count
export const yOf = (value: number, lowest: number, highest: number) => 100 * (1 - (value - lowest) / (highest - lowest || 1))

/** The line of a chart as an SVG path, interrupted where a value is missing. */
export function pathOf(values: (number | null)[], lowest: number, highest: number): string {
  return values.map((value, index) => value === null ? '' : `${(values[index - 1] ?? null) === null ? 'M' : 'L'}${xOf(index, values.length)} ${yOf(value, lowest, highest)}`).join('')
}
