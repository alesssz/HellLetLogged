import { STORED_FIELDS } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import type { Field, ReadValues } from '../../src/lib/draft'
import { EVERY_FIELD, groupsAfter, type Group } from '../../src/lib/groups'

const fieldsOf = (groups: Group[]) => groups.flatMap(({ fields }) => fields).toSorted()
const ALL = [...STORED_FIELDS.map(({ id }) => id as Field), 'note', 'totalScore', 'matchTime'].toSorted()

test('a form by hand has every field, once', () => {
  expect(fieldsOf(EVERY_FIELD)).toEqual(ALL)
})

test.each<[string, Partial<ReadValues>]>([
  ['clear', { values: { map: 'Hill 400', type: 'Warfare' } }],
  ['with doubts', { toCheck: ['deaths', 'result', 'server'], values: { type: 'Warfare' } }],
  ['without a title', { toCheck: ['map', 'type'] }],
  ['and the others of the match', { values: { map: 'Hill 400', type: 'Warfare', party: 'Germany', role: 'Medic', killScore: '56' } }],
])('a form after a screenshot %s has every field, once', (_, read) => {
  expect(fieldsOf(groupsAfter({ values: {}, unlisted: {}, toCheck: [], choices: {}, ...read }))).toEqual(ALL)
})

test('a screenshot that would fill in what is missing is asked for', () => {
  const aboutWith = (values: ReadValues['values']) => groupsAfter({ values, unlisted: {}, toCheck: [], choices: {} })[0]?.about
  expect(aboutWith({})).toBe('Or add the scoreboard and the experience of this match: they fill in most of it.')
  expect(aboutWith({ role: 'Medic' })).toBe('Or add the scoreboard of this match: it fills in most of it.')
  expect(aboutWith({ role: 'Medic', killScore: '0' })).toBeUndefined()
})

test('what the screens leave open comes first, and what they fill in stays in sight', () => {
  const [missing, suggested] = groupsAfter({ values: { type: 'Warfare', role: 'Medic', killScore: '0' }, unlisted: {}, toCheck: [], choices: {} })
  expect(missing?.fields).toEqual(['party', 'map', 'attackScore', 'defenceScore', 'supportScore', 'squadScore'])
  expect(suggested?.fields).toEqual(expect.arrayContaining(['type', 'role', 'killScore', 'level']))
})
