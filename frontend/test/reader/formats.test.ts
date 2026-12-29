import { describe, expect, test } from 'vitest'
import { parsePlayer, parseValue } from '../../src/reader/formats'

describe('values as the screen writes them', () => {
  test.each([
    ['count', '0', 0],
    ['count', '27', 27],
    ['count', '3,545', 3545],
    ['distance', '242M', 242],
    ['distance', '0M', 0],
    ['percent', '9.45%', 0.0945],
    ['percent', '100.00%', 1],
    ['ratio', '4.75', 4.75],
    ['ratio', '194.50', 194.5],
    ['duration', '0:09', 9],
    ['duration', '19:11', 1151],
    ['duration', '1:23:39', 5019],
    ['duration', '83:39', 5019],
  ] as const)('%s %s', (type, text, value) => {
    expect(parseValue(type, text)).toBe(value)
  })

  test.each([
    ['count', 'O', 0],
    ['count', 'A', 4],
    ['count', 'LL', 11],
    ['count', 'n', 11],
    ['distance', 'oM', 0],
    ['duration', 'l9:I1', 1151],
  ] as const)('%s with letters that look like digits: %s', (type, text, value) => {
    expect(parseValue(type, text)).toBe(value)
  })

  test.each([
    ['count', ''],
    ['count', '3,54'],
    ['count', '3545'],
    ['count', 'kills'],
    ['distance', '242'],
    ['percent', '9.45'],
    ['percent', '945%'],
    ['ratio', '475'],
    ['duration', '19:1'],
    ['duration', '4:75'],
    ['duration', '1911'],
  ] as const)('%s rejects %s, which the game never writes', (type, text) => {
    expect(parseValue(type, text)).toBeNull()
  })
})

describe('players', () => {
  test('are a name and the kills in brackets', () => {
    expect(parsePlayer('Vera (9)')).toEqual({ name: 'Vera', kills: 9 })
  })

  test('keep spaces, brackets and digits of the name', () => {
    expect(parsePlayer('[ABC] Old Joe 77 (12)')).toEqual({ name: '[ABC] Old Joe 77', kills: 12 })
  })

  test('are read when the brackets are mistaken for others', () => {
    expect(parsePlayer('Vera [9]')).toEqual({ name: 'Vera', kills: 9 })
    expect(parsePlayer('Vera {l)')).toEqual({ name: 'Vera', kills: 1 })
  })

  test('are rejected without a name or without kills', () => {
    expect(parsePlayer('(9)')).toBeNull()
    expect(parsePlayer('Vera')).toBeNull()
  })
})
