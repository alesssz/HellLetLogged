import { expect, test } from 'vitest'
import { compare } from '../scripts/compare'
import type { Reading } from '../src/reader/read-text'

const sure = <Value>(value: Value): Reading<Value> => ({ value, confidence: 1, doubtful: false })
const unsure = (value: number | null): Reading<number> => ({ value, confidence: 0.3, doubtful: true })

test('counts right values, and tells flagged errors from silent ones', () => {
  const result = compare(
    { headshots: sure(3), deaths: unsure(1), revives: sure(8), roadkills: unsure(null), teamKills: unsure(2) },
    { headshots: 3, deaths: 11, revives: 0, roadkills: 4, teamKills: 2 },
  )
  expect(result.total).toBe(5)
  expect(result.correct).toBe(2)
  expect(result.correctButDoubtful).toBe(1)
  expect(result.errors).toEqual([
    { field: 'deaths', expected: 11, read: 1, silent: false },
    { field: 'revives', expected: 0, read: 8, silent: true },
    { field: 'roadkills', expected: 4, read: null, silent: false },
  ])
})

test('a field that was not read at all is an error, not a gap in the count', () => {
  expect(compare({}, { headshots: 3 })).toMatchObject({
    total: 1, correct: 0, errors: [{ field: 'headshots', expected: 3, read: null, silent: true }],
  })
})
