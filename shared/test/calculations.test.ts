import { expect, test } from 'vitest'
import { calculatedOf, isWon, killDeathRatio, ratioFrom } from '../src'
import { LISTS } from './lists'
import { match } from './match'

test('a match is won when the player\'s own score, written first, is the higher', () => {
  expect(['5-0', '3-2', '2-3', '0-5'].map(isWon)).toEqual([true, true, false, false])
})

test('the K/D of a match without deaths is its kills', () => {
  expect(killDeathRatio(12, 5)).toBe(2.4)
  expect(killDeathRatio(12, 0)).toBe(12)
})

test('the ratios of the screen follow from its other values, rounded as it does', () => {
  expect(ratioFrom('accuracy', match({ shotsHit: 335, shotsFired: 3545 }))).toBe(0.0945)
  expect(ratioFrom('accuracy', match({ shotsHit: 0, shotsFired: 0 }))).toBe(0)
  expect(ratioFrom('kdRatio', match({ infantryKills: 62, killsInVehicle: 61, deaths: 3 }))).toBe(41)
  expect(ratioFrom('kdRatio', match({ infantryKills: 6, killsInVehicle: 0, deaths: 0 }))).toBe(6)
})

test('a ratio needs all its values, and an accuracy never passes 100%', () => {
  expect(ratioFrom('accuracy', match({ shotsHit: 5 }))).toBeNull()
  expect(ratioFrom('kdRatio', match())).toBeNull()
  expect(ratioFrom('accuracy', match({ shotsHit: 9, shotsFired: 5 }))).toBe(1)
})

test('the calculated columns follow from the others', () => {
  expect(calculatedOf(match({
    role: 'Crewman', result: '2-3', killScore: 1, attackScore: 20, defenceScore: 300, supportScore: 4000,
    infantryKills: 9, vehicleKills: 1, shotsFired: 40, deaths: 3, averageLife: 600,
  }), LISTS.role)).toEqual({ category: 'Armor', totalScore: 4321, won: null, lost: 1, efficiency: 0.25, matchTime: 2400 })
})

test('no shots give no efficiency', () => {
  expect(calculatedOf(match({ vehicleKills: 5, shotsFired: 0 }), LISTS.role).efficiency).toBe(0)
})

test('what follows from a missing value is missing', () => {
  expect(calculatedOf(match({ killScore: 1 }), LISTS.role)).toMatchObject({ totalScore: null, efficiency: null, matchTime: null })
})
