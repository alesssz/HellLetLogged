import { killDeathRatio, placeOf, timeOf, type MatchSummary } from '@hell-let-logged/shared'

const DAY = 86_400_000

/** The periods that end today, and their days. */
const RECENT = { 'Last 30 days': 30, 'Last 90 days': 90, 'Last 12 months': 365 }
export const RECENT_PERIODS = Object.keys(RECENT)

/** What each filter finds in a match: it fits when one of these is chosen. */
const VALUES = {
  period: ({ date }, today) => {
    const age = today.getTime() - Date.parse(date)
    return [date.slice(0, 4), ...Object.entries(RECENT).filter(([, days]) => age < (days + 1) * DAY).map(([name]) => name)]
  },
  map: ({ map }) => [placeOf(map)],
  time: ({ map }) => [timeOf(map)],
  role: ({ role }) => [role],
  party: ({ party }) => [party],
  type: ({ type }) => [type],
  server: ({ server }) => server ? [server] : [],
} satisfies Record<string, (match: MatchSummary, today: Date) => string[]>

export type Filter = keyof typeof VALUES
/** The choices of each filter. Without any, it lets every match through. */
export type Filters = Record<Filter, string[]>

export interface Query {
  search: string
  filters: Filters
}

export const FILTERS = Object.keys(VALUES) as Filter[]
export const NO_FILTERS: Filters = { period: [], map: [], time: [], role: [], party: [], type: [], server: [] }

const ratio = ({ infantryKills, deaths }: MatchSummary) => killDeathRatio(infantryKills, deaths)

const ORDERS = {
  'Newest first': (a, b) => b.match - a.match,
  'Oldest first': (a, b) => a.match - b.match,
  'Most kills': (a, b) => b.infantryKills - a.infantryKills,
  'Best K/D': (a, b) => ratio(b) - ratio(a),
} satisfies Record<string, (a: MatchSummary, b: MatchSummary) => number>

export type Sort = keyof typeof ORDERS
export const SORTS = Object.keys(ORDERS) as Sort[]

export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function find(matches: MatchSummary[], { search, filters }: Query, today: Date, ignored?: Filter): MatchSummary[] {
  const words = plain(search).split(/\s+/).filter(Boolean)
  const active = FILTERS.filter(filter => filter !== ignored && filters[filter].length)
  return matches.filter((match) => {
    if (!active.every(filter => VALUES[filter](match, today).some(value => filters[filter].includes(value)))) return false
    const text = plain([match.map, match.role, match.server, match.nemesis, match.victim].join(' '))
    return words.every(word => text.includes(word))
  })
}

export function selectMatches(matches: MatchSummary[], query: Query, sort: Sort, today = new Date()): MatchSummary[] {
  return find(matches, query, today).toSorted(ORDERS[sort])
}

/** What a filter can choose, each with the matches it would give beside the other filters: the most first. */
export function choicesFor(filter: Filter, matches: MatchSummary[], query: Query, today = new Date()): [value: string, count: number][] {
  const values = (match: MatchSummary) => VALUES[filter](match, today)
  const counts = new Map(matches.flatMap(values).map(value => [value, 0]))
  for (const value of find(matches, query, today, filter).flatMap(values)) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].toSorted(([a, first], [b, second]) => second - first || a.localeCompare(b))
}
