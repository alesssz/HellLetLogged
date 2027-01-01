import { expect, test } from 'vitest'
import { averageOf, overallOf, totalOf, usualOf } from '../src'
import { match } from './match'

test('totals and averages leave out the matches without the value, and say how many they cover', () => {
  const matches = [match({ headshots: 4 }), match({ headshots: 0 }), match({ headshots: null })]
  expect(totalOf(matches, 'headshots')).toEqual({ value: 4, matches: 2 })
  expect(averageOf(matches, 'headshots')).toEqual({ value: 2, matches: 2 })
})

test('a value no match has is missing, not zero', () => {
  const missing = { value: null, matches: 0 }
  for (const matches of [[], [match()]]) {
    expect(totalOf(matches, 'headshots')).toEqual(missing)
    expect(averageOf(matches, 'headshots')).toEqual(missing)
    expect(overallOf(matches, 'accuracy')).toEqual(missing)
  }
})

test('wins are counted, and their average is the share of matches won', () => {
  const matches = ['5-0', '3-2', '2-3', '4-1'].map(result => match({ result }))
  expect(totalOf(matches, 'won').value).toBe(3)
  expect(averageOf(matches, 'won').value).toBe(0.75)
})

test('calculated values are added up like the others', () => {
  const scored = match({ killScore: 100, attackScore: 20, defenceScore: 3, supportScore: 0 })
  expect(totalOf([scored, scored, match({ killScore: 9 })], 'totalScore')).toEqual({ value: 246, matches: 2 })
  expect(averageOf([match({ deaths: 3, averageLife: 600 }), match({ deaths: 0, averageLife: 1200 })], 'matchTime').value).toBe(1800)
})

test('the K/D of a group is its kills over its deaths, not the average of each K/D', () => {
  const matches = [match({ infantryKills: 30, deaths: 1 }), match({ infantryKills: 10, deaths: 9 })]
  expect(overallOf(matches, 'killDeath')).toEqual({ value: 4, matches: 2 })
})

test('matches without deaths add their kills to the K/D, and alone count as one death', () => {
  const unbeaten = match({ infantryKills: 12, deaths: 0 })
  expect(overallOf([unbeaten], 'killDeath').value).toBe(12)
  expect(overallOf([unbeaten, match({ infantryKills: 8, deaths: 4 })], 'killDeath').value).toBe(5)
})

test('the K/D counts neither vehicles nor the kills in vehicle, and ignores the one of the game', () => {
  expect(overallOf([match({ infantryKills: 60, deaths: 4, vehicleKills: 20, killsInVehicle: 40, kdRatio: 25 })], 'killDeath').value).toBe(15)
})

test('accuracy is missing without shots, and comes only from matches with both values', () => {
  expect(overallOf([match({ shotsHit: 0, shotsFired: 0 })], 'accuracy').value).toBeNull()
  const matches = [match({ shotsHit: 30, shotsFired: 100 }), match({ shotsHit: 50, shotsFired: 300 }), match({ shotsFired: 1000 }), match({ shotsHit: 70 })]
  expect(overallOf(matches, 'accuracy')).toEqual({ value: 0.2, matches: 2 })
})

test('efficiency counts vehicles too', () => {
  const matches = [match({ infantryKills: 9, vehicleKills: 1, shotsFired: 40 }), match({ infantryKills: 10, vehicleKills: 0, shotsFired: 60 })]
  expect(overallOf(matches, 'efficiency').value).toBe(0.2)
})

test('the average life weighs each match by its lives', () => {
  const matches = [match({ deaths: 0, averageLife: 3600 }), match({ deaths: 8, averageLife: 400 }), match({ deaths: 5 })]
  expect(overallOf(matches, 'averageLife')).toEqual({ value: 720, matches: 2 })
})

test('the shares of a score come from matches with both their values', () => {
  const matches = [
    match({ killScore: 50, attackScore: 300, defenceScore: 100, supportScore: 50, squadScore: 2000 }),
    match({ killScore: 0, attackScore: 0, defenceScore: 100, supportScore: 0, squadScore: 1000 }),
    match({ attackScore: 900 }),
  ]
  expect(overallOf(matches, 'attackShare')).toEqual({ value: 0.6, matches: 2 })
  expect(overallOf(matches, 'squadShare')).toEqual({ value: 0.2, matches: 2 })
})

test('the usual value is the average of what adds up, and the ratio of the whole group for the rest', () => {
  const matches = [match({ infantryKills: 30, deaths: 1 }), match({ infantryKills: 10, deaths: 9 })]
  expect(usualOf(matches, 'infantryKills').value).toBe(20)
  expect(usualOf(matches, 'killDeath').value).toBe(4)
})
