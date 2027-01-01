import type { Match } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { daysOf, FIGURES, figuresIn, formatTotal, formatUsual, GROUPINGS, groupsOf, monthsOf, ranked, scaleOf, type MatchGroup } from '../../src/lib/analysis'

const some = (count: number, changes: Partial<Match> = {}) => Array.from({ length: count }, () => match(changes))
const sizes = (groups: MatchGroup[]) => groups.map(([name, { length }]) => [name, length])

test('matches are split by party, the most played first, and in order of name when they are as many', () => {
  const matches = [...some(1, { party: 'USA' }), ...some(2, { party: 'Germany' }), ...some(1, { party: 'Canada' })]
  expect(sizes(groupsOf(matches, GROUPINGS.Party))).toEqual([['Germany', 2], ['Canada', 1], ['USA', 1]])
})

test('every month from the first to the last is there, those without matches too', () => {
  // The dates do not follow the numbers: some were recorded out of sequence.
  const matches = ['2026-02-28', '2025-11-01', '2026-02-01'].map(date => match({ date }))
  expect(sizes(monthsOf(matches))).toEqual([['2025-11', 1], ['2025-12', 0], ['2026-01', 0], ['2026-02', 2]])
  expect(monthsOf([])).toEqual([])
})

test('the scale of a chart has a few round steps, and room for the highest', () => {
  expect(scaleOf(104)).toEqual([0, 25, 50, 75, 100, 125])
  expect(scaleOf(7)).toEqual([0, 2, 4, 6, 8])
  expect(scaleOf(1)).toEqual([0, 1])
})

test('a day with more matches counts once', () => {
  expect(daysOf(['2026-10-01', '2026-10-01', '2026-10-03'].map(date => match({ date })))).toBe(2)
})

test('groups are ranked by any figure, both ways', () => {
  const groups: MatchGroup[] = [['Medic', some(10, { infantryKills: 4, deaths: 4 })], ['Sniper', some(12, { infantryKills: 9, deaths: 3 })]]
  const names = (...ranking: [keyof typeof FIGURES, boolean]) => ranked(groups, ...ranking).enough.map(([name]) => name)
  expect(names('K/D', false)).toEqual(['Sniper', 'Medic'])
  expect(names('K/D', true)).toEqual(['Medic', 'Sniper'])
  expect(names('Matches', true)).toEqual(['Medic', 'Sniper'])
})

test('a group without the figure comes last, both ways', () => {
  const groups: MatchGroup[] = [['Medic', some(10)], ['Sniper', some(10, { headshots: 3 })], ['Spotter', some(10, { headshots: 1 })]]
  for (const [lowestFirst, order] of [[false, ['Sniper', 'Spotter', 'Medic']], [true, ['Spotter', 'Sniper', 'Medic']]] as const) {
    expect(ranked(groups, 'Headshots', lowestFirst).enough.map(([name]) => name)).toEqual(order)
  }
})

test('a few matches are ranked apart, unless it is by how many they are', () => {
  const groups: MatchGroup[] = [['Medic', some(10)], ['Commander', some(9, { infantryKills: 90 })]]
  expect(sizes(ranked(groups, 'Kills', false).few)).toEqual([['Commander', 9]])
  expect(sizes(ranked(groups, 'Matches', false).enough)).toEqual([['Medic', 10], ['Commander', 9]])
})

test('wins are written as a share, the rest as an average, and what is missing as a dash', () => {
  const matches = [match({ result: '5-0' }), match({ result: '3-2' }), match({ result: '2-3' })]
  expect(formatUsual(matches, 'won')).toBe('67%')
  expect(formatUsual(matches, 'killDeath')).toBe('15.00')
  expect(formatUsual(matches, 'headshots')).toBe('–')
})

test('only what adds up has a total', () => {
  const matches = [match({ headshots: 1200, longestKill: 300, killStreak: 9, averageLife: 1000 }), match({ headshots: 34, averageLife: 440 })]
  expect(formatTotal(matches, 'headshots')).toBe('1,234')
  expect(formatTotal(matches, 'matchTime')).toBe('2 h')
  for (const id of ['longestKill', 'killStreak', 'averageLife', 'killDeath', 'accuracy'] as const) expect(formatTotal(matches, id)).toBeNull()
  expect(formatTotal(matches, 'revives')).toBe('–')
})

test('the figures of a section are its fields, with the ratios the app calculates', () => {
  expect(figuresIn(['deaths', 'nemesis', 'accuracy', 'kdRatio'])).toEqual(['deaths', 'accuracy', 'killDeath', 'efficiency'])
  expect(figuresIn(['squadScore', 'totalScore'])).toEqual(['squadScore', 'totalScore', 'matchTime'])
})
