import { expect, test } from 'vitest'
import { parseExpected } from '../scripts/expected'

test('values written as on the screen become those the reader gives', () => {
  expect(parseExpected({
    shotsFired: '3,545', longestKill: '242M', accuracy: '8.59%', kdRatio: '41.00', longestLife: '57:22', nemesis: 'Vera',
  })).toEqual({
    shotsFired: 3545, longestKill: 242, accuracy: 0.0859, kdRatio: 41, longestLife: 3442, nemesis: 'Vera',
  })
})

test('a value the screen would not write so is refused, with its field', () => {
  expect(() => parseExpected({ accuracy: '0.0859' })).toThrow('accuracy: "0.0859"')
  expect(() => parseExpected({ headshots: 'O' })).toThrow('headshots: "O"')
})

test('a field that is not on the screen is refused', () => {
  expect(() => parseExpected({ headshot: '3' })).toThrow('headshot')
})
