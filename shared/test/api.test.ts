import { expect, test } from 'vitest'
import { allowlistEntrySchema, profileChangesSchema } from '../src/index'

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
