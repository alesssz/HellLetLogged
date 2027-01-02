import { expect, test } from 'vitest'
import { allowlistEntrySchema, profileChangesSchema, progressSchema } from '../src/index'
import { LISTS } from './lists'

test('an email is kept in lower case and without spaces', () => {
  expect(allowlistEntrySchema.parse({ email: '  Vera@Example.test ' })).toEqual({ email: 'vera@example.test' })
  expect(allowlistEntrySchema.safeParse({ email: 'vera' }).success).toBe(false)
})

test('a profile can change its name, its sharing or both', () => {
  expect(profileChangesSchema.parse({ name: ' Vera ' })).toEqual({ name: 'Vera' })
  expect(profileChangesSchema.parse({ sharesMatches: true })).toEqual({ sharesMatches: true })
})

test.each([{}, { name: '' }, { name: '   ' }, { name: 'x'.repeat(61) }, { isAdmin: true }])('%j is not a change to a profile', (changes) => {
  expect(profileChangesSchema.safeParse(changes).success).toBe(false)
})

const progress = {
  startedOn: '2020-04-19', hoursPlayed: 1180.5, hoursOn: '2026-10-06',
  roleLevels: [{ role: 'Medic', level: 6, reachedOn: null }, { role: 'Sniper', level: 10, reachedOn: '2023-06-23' }],
}

test('hours and levels can be complete, or still empty', () => {
  for (const kept of [progress, { startedOn: null, hoursPlayed: null, hoursOn: null, roleLevels: [] }]) expect(progressSchema(LISTS).parse(kept)).toEqual(kept)
})

test.each([
  { hoursPlayed: -1 }, { hoursPlayed: 1_000_000 }, { hoursOn: 'today' }, { startedOn: '2026-10-07' }, { startedOn: '2024-01-01' },
  ...[{ role: 'Wizard' }, { level: 0 }, { level: 11 }, { level: 1.5 }, { role: 'Sniper' }].map(wrong => ({ roleLevels: [{ role: 'Medic', level: 6, reachedOn: null, ...wrong }, progress.roleLevels[1]] })),
])('hours and levels with %j are refused', (wrong) => {
  expect(progressSchema(LISTS).safeParse({ ...progress, ...wrong }).success).toBe(false)
})
