import { expect, test } from 'vitest'
import { addDays, addMonths, weeksOf } from '../../src/lib/calendar'

test('a month is shown in whole weeks, from Monday', () => {
  const weeks = weeksOf('2026-12-28')
  expect(weeks.map(([monday]) => monday)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'])
  expect(weeks.at(-1)?.at(-1)).toBe('2027-01-03')
  expect(weeksOf('2027-02-10')).toHaveLength(4)
  expect(weeksOf('2026-08-01')).toHaveLength(6)
})

test('days pass over months, years and changes of hour', () => {
  expect([addDays('2026-12-31', 1), addDays('2027-01-01', -1), addDays('2026-03-28', 7)]).toEqual(['2027-01-01', '2026-12-31', '2026-04-04'])
})

test('another month keeps the day, or takes its last', () => {
  expect([addMonths('2026-12-28', 1), addMonths('2026-01-31', 1), addMonths('2028-02-29', -12)]).toEqual(['2027-01-28', '2026-02-28', '2027-02-28'])
})
