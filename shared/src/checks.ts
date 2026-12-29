import { RATIOS, type RatioId } from './calculations'
import type { Match, MatchSummary, ScreenFieldId } from './fields'
import { placeOf } from './lists'

interface Rule {
  fields: ScreenFieldId[]
  message: string
  /** Given the values of the fields, in their order. */
  holds: (...values: number[]) => boolean
}

/** Something that is probably wrong, but only the player can tell. */
export interface Warning {
  fields: (keyof Match)[]
  message: string
}

/** The game calculates some values from the others, and rounds them: half a unit, or a whole one if it cuts them. */
const near = (a: number, b: number, unit: number) => Math.abs(a - b) <= unit * 1.01

const ratioRule = (id: RatioId, message: string): Rule => ({
  fields: [...RATIOS[id].from, id],
  message,
  holds: (...values) => near(values.at(-1) ?? 0, RATIOS[id].of(...values.slice(0, -1)), 10 ** -RATIOS[id].digits),
})

const RULES: Rule[] = [
  ratioRule('kdRatio', 'The K/D is not (infantry kills + kills in vehicle) / deaths'),
  ratioRule('accuracy', 'The accuracy is not shots hit / shots fired'),
  {
    fields: ['shotsHit', 'shotsFired'],
    message: 'More shots hit than fired',
    holds: (hit = 0, fired = 0) => hit <= fired,
  },
  {
    fields: ['headshots', 'infantryKills'],
    message: 'More headshots than infantry kills',
    holds: (headshots = 0, kills = 0) => headshots <= kills,
  },
  {
    fields: ['shortestLife', 'averageLife', 'longestLife'],
    message: 'The average life is not between the shortest and the longest',
    holds: (shortest = 0, average = 0, longest = 0) => shortest <= average && average <= longest,
  },
]

/** The rules that the values break. A missing value breaks none. */
export function inconsistencies(match: Partial<Match>) {
  return RULES.filter(({ fields, holds }) => {
    const values = fields.map(field => match[field]).filter(value => typeof value === 'number')
    return values.length === fields.length && !holds(...values)
  }).map(({ fields, message }) => ({ fields, message }))
}

/** Map and result as the screen shows them, without what the player adds: the time of day can differ. */
export function isLike(a: MatchSummary, b: MatchSummary): boolean {
  return a.date === b.date && placeOf(a.map) === placeOf(b.map) && a.result === b.result
    && a.infantryKills === b.infantryKills && a.deaths === b.deaths
}

/** What the player should confirm before saving a match beside the `others` they recorded. */
export function warningsFor(match: Match, others: MatchSummary[]): Warning[] {
  const twin = others.find(other => isLike(match, other))
  return [
    ...inconsistencies(match),
    ...twin ? [{ fields: ['match' as const], message: `It looks like match ${twin.match}, already recorded` }] : [],
  ]
}
