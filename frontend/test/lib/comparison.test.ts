import { expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { compare, CRITERIA, highlights, similarTo, usualCriteria } from '../../src/lib/comparison'

const PLAYED = match({ match: 100 })
const some = (count: number, changes: Parameters<typeof match>[0] = {}) => Array.from({ length: count }, (_, index) => match({ match: index + 1, ...changes }))

test('a match is compared with the others that share what is asked, never with itself', () => {
  const others = [match({ match: 1 }), match({ match: 2, party: 'URSS' }), match({ match: 3, map: 'Foy Day' })]
  const numbers = (same: Parameters<typeof similarTo>[2]) => similarTo(PLAYED, [PLAYED, ...others], same).map(({ match }) => match)
  expect(numbers([...CRITERIA])).toEqual([1])
  expect(numbers(['map'])).toEqual([1, 2])
  expect(numbers([])).toEqual([1, 2, 3])
})

test('with fewer than 10 matches alike, the party is left out first, then the type, then the map', () => {
  expect(usualCriteria(PLAYED, some(10))).toEqual(['map', 'type', 'role', 'party'])
  expect(usualCriteria(PLAYED, [...some(9), match({ match: 50, party: 'URSS' })])).toEqual(['map', 'type', 'role'])
  expect(usualCriteria(PLAYED, [...some(9), match({ match: 50, type: 'Offensive US' })])).toEqual(['map', 'role'])
  expect(usualCriteria(PLAYED, [...some(9), match({ match: 50, map: 'Foy Day' })])).toEqual(['role'])
  expect(usualCriteria(PLAYED, [])).toEqual(['role'])
})

test('a value is unusual when it is beyond the average and 85% of the others', () => {
  const others = Array.from({ length: 20 }, (_, index) => match({ match: index + 1, infantryKills: index + 1 }))
  const with_ = (infantryKills: number) => compare(match({ infantryKills }), others, 'infantryKills')
  expect(with_(18)).toMatchObject({ value: 18, usual: 10.5, side: 'higher', beyond: 17, matches: 20, unusual: true, tone: 'better' })
  expect(with_(17)).toMatchObject({ beyond: 16, unusual: false })
  expect(with_(3)).toMatchObject({ side: 'lower', beyond: 17, unusual: true, tone: 'worse' })
})

test('a value above most of the others is not unusual if the average is higher still', () => {
  const others = [...some(9, { infantryKills: 0 }), match({ match: 50, infantryKills: 100 })]
  expect(compare(match({ infantryKills: 5 }), others, 'infantryKills')).toMatchObject({ side: 'lower', unusual: false })
})

test('with fewer than 5 matches nothing is unusual', () => {
  expect(compare(match({ infantryKills: 99 }), some(4), 'infantryKills')?.unusual).toBe(false)
  expect(compare(match({ infantryKills: 99 }), some(5), 'infantryKills')?.unusual).toBe(true)
})

test('only the matches that have the value count, and a missing one is not compared', () => {
  const others = [...some(3, { headshots: 2 }), ...some(5)]
  expect(compare(match({ headshots: 6 }), others, 'headshots')).toMatchObject({ usual: 2, matches: 3 })
  expect(compare(match(), others, 'headshots')).toBeNull()
  expect(compare(match({ headshots: 6 }), some(5), 'headshots')).toBeNull()
})

test('fewer deaths are better, and what is neither good nor bad has no tone', () => {
  const others = some(5, { deaths: 10, shotsFired: 100 })
  expect(compare(match({ deaths: 2 }), others, 'deaths')).toMatchObject({ side: 'lower', tone: 'better' })
  expect(compare(match({ deaths: 20 }), others, 'killDeath')).toMatchObject({ side: 'lower', tone: 'worse' })
  expect(compare(match({ shotsFired: 200 }), others, 'shotsFired')).toMatchObject({ unusual: true, tone: null })
})

test('what stood out is at most three values on each side, the rarest first', () => {
  const others = Array.from({ length: 10 }, (_, index) => match({ match: index + 1, infantryKills: 20, deaths: 10, headshots: index, killStreak: 5, revives: 1 }))
  const { better, worse } = highlights(match({ infantryKills: 40, deaths: 5, headshots: 9, killStreak: 9, revives: 0 }), others)
  expect(better.map(({ id }) => id)).toEqual(['killDeath', 'infantryKills', 'deaths'])
  expect(worse.map(({ id }) => id)).toEqual(['revives'])
  expect(highlights(match({ infantryKills: 20, deaths: 10, headshots: 9 }), others).better.map(({ id, beyond }) => [id, beyond])).toContainEqual(['headshots', 9])
})
