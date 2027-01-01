import type { Match } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { CHARTS, figureOf, latestMatches, latestOf, linesOf, pathOf, toneOfTrend, trendOf } from '../../src/lib/trends'

const figures = (...values: (number | null)[]) => values.map(value => ({ value, matches: 10 }))
const numbered = (count: number, changes: Partial<Match> = {}) => Array.from({ length: count }, (_, index) => match({ match: index + 1, ...changes }))

test('a chart has the figure of each group, and how many matches it covers', () => {
  const matches = [match({ headshots: 4 }), match({ headshots: 1 }), match()]
  expect(figureOf(matches, 'Headshots')).toEqual({ value: 2.5, matches: 2 })
  expect(figureOf([], 'Headshots')).toEqual({ value: null, matches: 0 })
})

test('a month counts as one in the chart of the matches, even without any', () => {
  expect(figureOf(numbered(3), 'Matches')).toEqual({ value: 3, matches: 1 })
  expect(figureOf([], 'Matches')).toEqual({ value: 0, matches: 1 })
})

test('no chart is there twice', () => {
  expect(new Set(CHARTS).size).toBe(CHARTS.length)
})

test('a trend is the straight line closest to the values, whatever is missing', () => {
  expect(trendOf(figures(null, 1, 2, null, 4, null))).toEqual({ from: { index: 1, value: 1 }, to: { index: 4, value: 4 }, clear: true })
})

test('each value weighs as much as the matches it covers', () => {
  const light = trendOf([...figures(2, 2, 2), { value: 20, matches: 1 }])
  const heavy = trendOf([...figures(2, 2, 2), { value: 20, matches: 100 }])
  expect(light?.to.value).toBeLessThan(heavy?.to.value ?? 0)
})

test('a trend is clear only when it stands out from the changes of each value', () => {
  expect(trendOf(figures(1, 3, 2, 4, 3, 5))?.clear).toBe(true)
  expect(trendOf(figures(1, 9, 2, 8, 3, 7))?.clear).toBe(false)
  expect(trendOf(figures(2, 2, 2))?.clear).toBe(false)
})

test('a clear trend is better or worse by what it follows, and neither for the rest', () => {
  const up = trendOf(figures(1, 2, 3))
  expect(up && [toneOfTrend('K/D', up), toneOfTrend('Deaths', up), toneOfTrend('Shots fired', up), toneOfTrend('Matches', up)]).toEqual(['better', 'worse', null, null])
  const unclear = trendOf(figures(1, 9, 2, 8, 3, 7))
  expect(unclear && toneOfTrend('K/D', unclear)).toBeNull()
})

test('the lines of a chart suit what it shows: bars start from zero, and lives go by minutes', () => {
  expect(linesOf('Matches', [30, 48])).toEqual([0, 10, 20, 30, 40, 50])
  expect(linesOf('K/D', [1.2, 3.1])).toEqual([1, 1.5, 2, 2.5, 3, 3.5])
  expect(linesOf('Average life', [200, 470])).toEqual([180, 240, 300, 360, 420, 480])
})

test('two values are no trend, and a trend never goes below zero', () => {
  expect(trendOf(figures(1, 2))).toBeNull()
  expect(trendOf(figures(9, 1, 0, 0))?.to.value).toBe(0)
})

test('the line of a chart stops where a value is missing', () => {
  expect(pathOf([0, 10, null, 5], 0, 10)).toBe('M12.5 100L37.5 0M87.5 50')
})

test('the latest matches are in order of number, and no more than fit a chart', () => {
  const groups = latestMatches(numbered(60).toReversed())
  expect(groups).toHaveLength(50)
  expect([groups[0]?.[0], groups.at(-1)?.[0]]).toEqual(['11', '60'])
})

test('the latest 10 matches of a role are beside those before, unless these are few', () => {
  const { latest, before } = latestOf(numbered(25).toReversed())
  expect(latest.map(({ match }) => match)).toEqual([16, 17, 18, 19, 20, 21, 22, 23, 24, 25])
  expect(before).toHaveLength(15)
  expect(latestOf(numbered(19)).before).toHaveLength(0)
})
