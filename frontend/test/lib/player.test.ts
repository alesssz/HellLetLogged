import { expect, test } from 'vitest'
import { shownOf } from '../../src/lib/player'

test('the pages of who shares have the same addresses, below their own', () => {
  expect(shownOf(null).at('/matches/3')).toBe('/matches/3')
  expect(shownOf({ id: 'v', name: 'Vera' }).at('/matches/3')).toBe('/players/v/matches/3')
})

test('a text written for the player names who the matches are of', () => {
  const texts = ['Your matches', 'You killed most', 'Killed you most', 'far from your average']
  expect(texts.map(shownOf(null).worded)).toEqual(texts)
  expect(texts.map(shownOf({ id: 'v', name: 'Vera' }).worded)).toEqual(['Vera\'s matches', 'Vera killed most', 'Killed Vera most', 'far from Vera\'s average'])
  expect(shownOf({ id: 'v', name: 'Vera '.repeat(9).trim() }).worded('Your matches')).toBe('Vera Vera Vera Vera…\'s matches')
  expect(shownOf({ id: 'v', name: '$&you' }).worded('Killed you')).toBe('Killed $&you')
})
