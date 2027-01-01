import { totalOf, type Match } from '@hell-let-logged/shared'

export interface Opponent {
  name: string
  /** The matches where they are the nemesis, and those where they are the victim: the latest first, as all below. */
  nemesis: Match[]
  victim: Match[]
  /** Either way, each once. */
  matches: Match[]
  killedYou: number
  killed: number
}

export interface Clan extends Opponent {
  players: Opponent[]
}

function measured(name: string, nemesis: Match[], victim: Match[], matches: Match[]): Opponent {
  return { name, nemesis, victim, matches, killedYou: totalOf(nemesis, 'nemesisKills').value ?? 0, killed: totalOf(victim, 'victimKills').value ?? 0 }
}

/** The nemeses and the victims, one for each nickname, in capitals or not. */
export function opponentsOf(matches: Match[]): Opponent[] {
  const found = new Map<string, Pick<Opponent, 'name' | 'nemesis' | 'victim' | 'matches'>>()
  for (const match of matches) {
    for (const side of ['nemesis', 'victim'] as const) {
      const name = match[side]
      if (!name) continue
      const opponent = found.get(name.toLowerCase()) ?? { name, nemesis: [], victim: [], matches: [] }
      found.set(name.toLowerCase(), opponent)
      opponent[side].push(match)
      if (opponent.matches.at(-1) !== match) opponent.matches.push(match)
    }
  }
  return [...found.values()].map(({ name, nemesis, victim, matches }) => measured(name, nemesis, victim, matches))
}

const LETTER = '[\\p{L}\\p{N}]'
const STARTS = new RegExp(`^${LETTER}`, 'u')
const ENDS = new RegExp(`${LETTER}$`, 'u')

/** Finds a tag as a word of its own, or `BZ` would also be in `climbz`. Recruits often have an `r` after it. */
function patternOf(tag: string): RegExp {
  const before = STARTS.test(tag) ? `(?<!${LETTER})` : ''
  const after = ENDS.test(tag) ? `r?(?!${LETTER})` : ''
  return new RegExp(before + tag.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&') + after, 'iu')
}

export const isOfClan = (name: string, tag: string) => patternOf(tag).test(name)

export function clanOf(tag: string, opponents: Opponent[]): Clan {
  const pattern = patternOf(tag)
  const players = opponents.filter(({ name }) => pattern.test(name))
  const all = (matches: 'nemesis' | 'victim' | 'matches') => players.flatMap(player => player[matches])
  return { ...measured(tag, all('nemesis'), all('victim'), [...new Set(all('matches'))]), players }
}

/** How many more kills a match than the other side, null unless there are matches of both. */
export function differenceOf({ nemesis, victim, killedYou, killed }: Opponent): number | null {
  return nemesis.length && victim.length ? killed / victim.length - killedYou / nemesis.length : null
}

const ORDERS = {
  'Killed you most': (a, b) => b.killedYou - a.killedYou || b.nemesis.length - a.nemesis.length,
  'You killed most': (a, b) => b.killed - a.killed || b.victim.length - a.victim.length,
  'Met most often': (a, b) => b.matches.length - a.matches.length || b.killedYou + b.killed - a.killedYou - a.killed,
} satisfies Record<string, (a: Opponent, b: Opponent) => number>

export type Order = keyof typeof ORDERS
export const ORDER_NAMES = Object.keys(ORDERS) as Order[]

export const ordered = <Found extends Opponent>(opponents: Found[], order: Order): Found[] => opponents.toSorted(ORDERS[order])

/** How many players make a tag worth suggesting. */
const SHARED = 4

/** What several nicknames have in brackets, or before a bar, and no clan followed explains. */
export function tagsSeen(opponents: Opponent[], followed: string[]): { tag: string, players: number }[] {
  const seen = opponents.flatMap(({ name }) => [...name.matchAll(/(?:^|[[({|<])\s*([^\s[\](){}<>|=]{2,7})\s*[\])}|>]/g)].map(([, tag = '']) => tag))
  return [...Map.groupBy(seen, tag => tag.toLowerCase()).values()]
    .filter(({ length }) => length >= SHARED)
    .flatMap(([tag = '']) => followed.some(other => isOfClan(tag, other) || isOfClan(other, tag)) ? [] : [{ tag, players: clanOf(tag, opponents).players.length }])
    .toSorted((a, b) => b.players - a.players)
}
