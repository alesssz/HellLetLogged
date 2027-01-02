import { expect, test } from 'vitest'
import { hoursADay, latestStep, parseHours, roleRows, daysTo } from '../../src/lib/progress'
import { LISTS } from '../../../shared/test/lists'

const on = (startedOn: string | null, hoursPlayed: number | null, hoursOn: string | null) => ({ startedOn, hoursPlayed, hoursOn, roleLevels: [] })

test('the hours a day go from the first day to the one the hours are of', () => {
  expect(hoursADay(on('2026-01-01', 50, '2026-01-11'))).toBe(5)
  expect(hoursADay(on('2026-01-01', 0, '2026-01-11'))).toBe(0)
})

test('without one of the three, or on the first day, there are no hours a day', () => {
  for (const missing of [on(null, 50, '2026-01-11'), on('2026-01-01', null, null), on('2026-01-01', 50, null), on('2026-01-01', 5, '2026-01-01')]) {
    expect(hoursADay(missing)).toBeNull()
  }
})

test('a level took the days since the first one, over the changes of hour', () => {
  expect(daysTo('2021-01-11', '2020-04-19')).toBe(267)
})

const LEVELS = [
  { role: 'Medic', level: 6, reachedOn: null }, { role: 'Sniper', level: 10, reachedOn: '2023-06-23' },
  { role: 'Officer', level: 10, reachedOn: '2021-01-11' }, { role: 'Crewman', level: 6, reachedOn: '2026-01-27' },
]

test('every role has a row, the highest level first, then the first reached', () => {
  expect(roleRows(LEVELS, LISTS.role).map(({ role, level }) => [role, level])).toEqual([['Officer', 10], ['Sniper', 10], ['Crewman', 6], ['Medic', 6], ['Anti-Tank', null]])
})

test('a hidden role is listed only when it has a level', () => {
  const roles = LISTS.role.map(entry => ({ ...entry, hidden: true }))
  expect(roleRows(LEVELS.slice(0, 1), roles)).toEqual([LEVELS[0]])
})

test('the latest step is the last date, if any level has one', () => {
  expect(latestStep(LEVELS)?.role).toBe('Crewman')
  expect(latestStep(LEVELS.slice(0, 1))).toBeUndefined()
})

test('hours are typed with either mark for the decimals', () => {
  expect(['4234.5', '4,234.5', '4234,5', ' 4,234 ', ''].map(parseHours)).toEqual([4234.5, 4234.5, 4234.5, 4234, null])
  expect(parseHours('a lot')).toBeNaN()
})
