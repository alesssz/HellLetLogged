import type { Comparable, Match } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { bandOf, heldBy, RECORDS, recordsOf, spreadOf } from '../../src/lib/records'

/** The newest first, as the API sends them. */
const played = (...changes: Partial<Match>[]) => changes.map((values, index) => match({ match: index + 1, ...values })).reverse()
const bestOf = (matches: Match[], id: Comparable) => recordsOf(matches, [id])[0]?.best

test('a record is the highest value, with the one it beat', () => {
  const best = bestOf(played({ headshots: 3 }, { headshots: 5 }, { headshots: 4 }, { headshots: 9 }, { headshots: 7 }), 'headshots')
  expect(best).toMatchObject({ value: 9, match: { match: 4 }, before: { value: 5, match: { match: 2 } }, equalled: 0 })
})

test('a record stays with the first match to reach it', () => {
  expect(bestOf(played({ revives: 2 }, { revives: 6 }, { revives: 6 }, { revives: 6 }), 'revives')).toMatchObject({ match: { match: 2 }, equalled: 2 })
})

test('the first value recorded beat nothing, and zero is no record', () => {
  expect(bestOf(played({}, { roadkills: 0 }, { roadkills: 6 }), 'roadkills')).toMatchObject({ value: 6, before: null })
  expect(bestOf(played({}, { roadkills: 0 }), 'roadkills')).toBeNull()
})

test('the K/D is the calculated one, not the original', () => {
  const best = bestOf(played({ infantryKills: 70, deaths: 1, kdRatio: 120 }, { infantryKills: 97, deaths: 1, kdRatio: 97 }), 'killDeath')
  expect(best).toMatchObject({ value: 97, match: { match: 2 } })
})

test('accuracy and efficiency need enough shots', () => {
  const few = { shotsFired: 49, shotsHit: 49, infantryKills: 49, vehicleKills: 0 }
  const enough = { shotsFired: 50, shotsHit: 25, infantryKills: 10, vehicleKills: 0 }
  for (const [id, value] of [['accuracy', 0.5], ['efficiency', 0.2]] as const) expect(bestOf(played(few, enough), id)).toMatchObject({ value, match: { match: 2 } })
})

test('no record is there twice', () => {
  const ids = Object.values(RECORDS).flat()
  expect(new Set(ids).size).toBe(ids.length)
})

test('a match holds the records it beat, until another beats them', () => {
  const [third, second, first] = played({ headshots: 3, revives: 1 }, { headshots: 5, revives: 4 }, { headshots: 4, revives: 9 }) as [Match, Match, Match]
  const ids = (match: Match, matches: Match[]) => heldBy(match, matches).map(({ id }) => id)
  expect(ids(second, [third, second, first])).toEqual(['headshots'])
  expect(ids(second, [second, first])).toEqual(['headshots', 'revives'])
  expect(ids(first, [first])).toEqual([])
})

test('a match holds the records of the values it has now, whether it is among the others or not', () => {
  const [second, first] = played({ headshots: 3 }, { headshots: 5 }) as [Match, Match]
  expect(heldBy(second, [first])).toHaveLength(1)
  expect(heldBy({ ...second, headshots: 2 }, [second, first])).toEqual([])
})

test('the worst values are not records to hold', () => {
  const [second, first] = played({ deaths: 10, infantryKills: 0 }, { deaths: 20, infantryKills: 0 }) as [Match, Match]
  expect(heldBy(second, [first])).toEqual([])
})

test('distances are counted by the hundred, those of zero apart', () => {
  const distances = [0, 1, 100, 101, 301, null].map(longestKill => match({ longestKill }))
  expect(spreadOf(distances, 'longestKill')).toEqual([1, 2, 1, 0, 1])
  expect(spreadOf([match({ longestKill: 0 })], 'longestKill')).toEqual([1])
  expect([0, 1, 5].map(bandOf)).toEqual(['0 m', '1–100 m', '401–500 m'])
})
