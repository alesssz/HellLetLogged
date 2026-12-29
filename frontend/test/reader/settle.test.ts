import { expect, test } from 'vitest'
import { settle } from '../../src/reader/settle'

test('the reading most attempts agree on wins', () => {
  expect(settle(['27', '27', '21'], 2)?.text).toBe('27')
})

test('the votes of a possible alternative count against the winner', () => {
  expect(settle(['27', '27', '27', '21'], 2)?.confidence).toBe(0.5)
  expect(settle(['27', '27', '21', '21'], 2)?.confidence).toBe(0)
})

test('an alternative with the wrong number of characters does not count against it', () => {
  expect(settle(['19:11', '19:11', '19:1', '19:1'], 5)?.confidence).toBe(0.5)
})

test('readings with as many characters as the image come first', () => {
  expect(settle(['19:1', '19:1', '19:11'], 5)?.text).toBe('19:11')
})

test('a reading with the wrong number of characters is worth half', () => {
  expect(settle(['1', '1'], 2)).toEqual({ text: '1', confidence: 0.5 })
})

test('failed attempts lower the confidence', () => {
  expect(settle(['4', null, null, null], 1)).toEqual({ text: '4', confidence: 0.25 })
})

test('spaces do not count as characters', () => {
  expect(settle(['Old Joe (9)'], 9)).toEqual({ text: 'Old Joe (9)', confidence: 1 })
})

test('nothing is settled without a reading', () => {
  expect(settle([null, null], 1)).toBeNull()
})
