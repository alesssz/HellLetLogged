import type { Match } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { compareWithUsual, lowPairs } from '../../src/lib/to-improve'

/** As many matches as the kills given, in order, each with 10 deaths. */
const played = (map: string, kills: number[], changes: Partial<Match> = {}) =>
  kills.map((infantryKills, index) => match({ match: index + 1, map, infantryKills, deaths: 10, ...changes }))
const around = (kills: number, count = 10) => Array.from({ length: count }, (_, index) => kills + (index % 2 ? 1 : -1))
const compare = (matches: Match[]) => compareWithUsual(matches, matches)

test('a place is compared with the same role on the other maps, its times of day together', () => {
  const matches = [...played('Foy Day', around(10, 6)), ...played('Foy Night', around(10, 6)), ...played('Kursk Day', around(20)), ...played('Kursk Day', around(90), { role: 'Sniper' })]
  const [foy, kursk, ...others] = compare(matches)
  expect(foy).toMatchObject({ map: 'Foy', role: 'Medic', here: 1, usual: 2, below: true })
  expect(foy?.matches).toHaveLength(12)
  expect(kursk).toMatchObject({ map: 'Kursk', here: 2, usual: 1, below: false })
  expect(others).toEqual([])
})

test('a gap that the changes between matches explain is not told', () => {
  const [foy] = compare([...played('Foy Day', [1, 30, 2, 40, 5, 35, 3, 38, 4, 22]), ...played('Kursk Day', around(20))])
  expect(foy).toMatchObject({ here: 1.8, usual: 2, below: false })
})

test('both sides need at least 10 matches', () => {
  expect(compare([...played('Foy Day', around(10, 9)), ...played('Kursk Day', around(20, 30))])).toEqual([])
})

test('the widest gap comes first, with the K/D of the latest 10 matches', () => {
  const foy = [...around(10), ...around(30)].map((infantryKills, index) => match({ match: index + 1, map: 'Foy Day', infantryKills, deaths: 10 }))
  const found = compare([...foy.toReversed(), ...played('Kursk Day', around(10)), ...played('Carentan Day', around(50))])
  expect(found.map(({ map }) => map)).toEqual(['Kursk', 'Foy', 'Carentan'])
  expect(found[1]).toMatchObject({ here: 2, usual: 3, latest: 3 })
})

test('with a map chosen, the usual K/D still comes from the others', () => {
  const foy = played('Foy Day', around(10))
  expect(compareWithUsual(foy, [...foy, ...played('Kursk Day', around(20))])).toMatchObject([{ map: 'Foy', usual: 2, below: true }])
})

test('the pairs with a K/D of 1 or less are those of each time of day, even of a single match, the lowest first', () => {
  const matches = [...played('Foy Day', [30]), ...played('Foy Night', [10]), ...played('Kursk Day', [2, 8]), ...played('Kursk Day', [11], { role: 'Sniper' })]
  expect(lowPairs(matches)).toMatchObject([
    { map: 'Kursk Day', role: 'Medic', kills: 10, deaths: 20, here: 0.5 },
    { map: 'Foy Night', role: 'Medic', kills: 10, deaths: 10, here: 1 },
  ])
})

test('without deaths the K/D is the kills', () => {
  expect(lowPairs([match({ infantryKills: 0, deaths: 0 })])).toMatchObject([{ here: 0 }])
  expect(lowPairs([match({ infantryKills: 2, deaths: 0 })])).toEqual([])
})
