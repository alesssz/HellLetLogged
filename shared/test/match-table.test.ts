import { expect, test } from 'vitest'
import { fromTable, toTable } from '../src'
import { match } from './match'

test('matches sent as a table come back as they were', () => {
  const matches = [match({ match: 2, headshots: 0, server: 'Iron Orchard', note: 'Twice by a tank' }), match()]
  expect(fromTable(toTable(matches))).toEqual(matches)
  expect(fromTable(toTable([]))).toEqual([])
})
