import { expect, test } from 'vitest'
import { inconsistencies, warningsFor } from '../src'
import { match } from './match'

const RIGHT = {
  infantryKills: 60, killsInVehicle: 40, deaths: 4, kdRatio: 25, headshots: 60, shotsHit: 50, shotsFired: 400, accuracy: 0.125,
  shortestLife: 10, averageLife: 100, longestLife: 1000,
}
const messages = (changes: Partial<typeof RIGHT>) => inconsistencies({ ...RIGHT, ...changes }).map(({ message }) => message)

test('values that agree raise no doubt', () => {
  expect(messages({})).toEqual([])
})

test('the K/D must follow from kills, kills in vehicle and deaths', () => {
  expect(inconsistencies({ ...RIGHT, kdRatio: 15 })).toEqual([{
    fields: ['infantryKills', 'killsInVehicle', 'deaths', 'kdRatio'], message: 'The K/D is not (infantry kills + kills in vehicle) / deaths',
  }])
})

test('no deaths count as one', () => {
  expect(messages({ deaths: 0, kdRatio: 100 })).toEqual([])
})

test('the accuracy must follow from the shots', () => {
  expect(messages({ shotsFired: 900 })).toEqual(['The accuracy is not shots hit / shots fired'])
  expect(messages({ shotsHit: 0, shotsFired: 0, accuracy: 0 })).toEqual([])
})

test('there cannot be more shots hit than fired', () => {
  expect(messages({ shotsHit: 31, shotsFired: 0, accuracy: 0 })).toContain('More shots hit than fired')
})

test('there cannot be more headshots than kills', () => {
  expect(messages({ headshots: 61 })).toEqual(['More headshots than infantry kills'])
})

test.each([{ shortestLife: 101 }, { averageLife: 1001 }])('lives must go from the shortest to the longest: %j', (changes) => {
  expect(messages(changes)).toEqual(['The average life is not between the shortest and the longest'])
})

test('a single life is the shortest, the average and the longest', () => {
  expect(messages({ shortestLife: 100, longestLife: 100 })).toEqual([])
})

test('a missing value contradicts nothing', () => {
  expect(inconsistencies(match({ headshots: 5, shotsHit: 5 }))).toEqual([])
})

test('a match like another of the same day may be its duplicate', () => {
  const others = [match({ match: 7 }), match({ match: 8, deaths: 5 }), match({ match: 9, date: '2026-10-02' })]
  expect(warningsFor(match({ match: 10, map: 'Kursk Night', role: 'Officer' }), others)).toEqual([
    { fields: ['match'], message: 'It looks like match 7, already recorded' },
  ])
  expect(warningsFor(match({ match: 10, infantryKills: 61 }), others)).toEqual([])
})
