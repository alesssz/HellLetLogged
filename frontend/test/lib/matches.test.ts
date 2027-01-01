import type { MatchSummary } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { choicesFor, filterMatches, NO_FILTERS, onMap, selectMatches, type Filters } from '../../src/lib/matches'

const match = (number: number, changes: Partial<MatchSummary> = {}): MatchSummary => ({
  match: number, date: '2026-10-01', map: 'Kursk Day', type: 'Warfare', level: 90, party: 'USA', role: 'Medic', result: '3-2',
  infantryKills: 10, deaths: 5, nemesis: null, victim: null, server: null, ...changes,
})
const matches = [
  match(4, { map: 'Kursk Night', role: 'Crewman', nemesis: 'Pellworm', server: 'Iron Orchard #1' }),
  match(3, { map: 'Sainte-Mère-Église Day', infantryKills: 12, deaths: 0 }),
  match(2, { date: '2026-09-10', role: 'Sniper' }),
  match(1, { date: '2025-12-31', infantryKills: 20, deaths: 10 }),
]
const TODAY = new Date('2026-10-10T12:00:00Z')
const query = (search: string, filters: Partial<Filters> = {}) => ({ search, filters: { ...NO_FILTERS, ...filters } })
const numbers = (search: string, filters?: Partial<Filters>, sort: Parameters<typeof selectMatches>[2] = 'Newest first') =>
  selectMatches(matches, query(search, filters), sort, TODAY).map(({ match }) => match)

test('the search looks at maps, roles, servers and players, whatever the case and accents', () => {
  expect(numbers(' mere-eglise ')).toEqual([3])
  expect(numbers('PELL')).toEqual([4])
  expect(numbers('medic kursk')).toEqual([1])
})

test('a match fits any of the choices of a filter, and every filter', () => {
  expect(numbers('', { role: ['Crewman', 'Sniper'] })).toEqual([4, 2])
  expect(numbers('', { role: ['Crewman', 'Sniper'], server: ['Iron Orchard #1'] })).toEqual([4])
})

test('a map is one place, at any time of day', () => {
  expect(numbers('', { map: ['Kursk'] })).toEqual([4, 2, 1])
  expect(numbers('', { map: ['Kursk'], time: ['Night'] })).toEqual([4])
})

test('a period is a year, or the days up to today', () => {
  expect(numbers('', { period: ['2025'] })).toEqual([1])
  expect(numbers('', { period: ['Last 30 days'] })).toEqual([4, 3, 2])
  expect(numbers('', { period: ['Last 30 days'], role: ['Medic'] })).toEqual([3])
})

test('each choice says how many matches it would give with the other filters', () => {
  const choices = (filter: keyof Filters, filters?: Partial<Filters>) => choicesFor(filter, matches, query('', filters), TODAY)
  expect(choices('role')).toEqual([['Medic', 2], ['Crewman', 1], ['Sniper', 1]])
  expect(choices('role', { role: ['Medic'], map: ['Kursk'] })).toEqual([['Crewman', 1], ['Medic', 1], ['Sniper', 1]])
  expect(choices('role', { time: ['Night'] })).toEqual([['Crewman', 1], ['Medic', 0], ['Sniper', 0]])
  expect(choices('server')).toEqual([['Iron Orchard #1', 1]])
})

test('some filters can be ignored, to compare a map with all the others', () => {
  const filters = { ...NO_FILTERS, map: ['Kursk'], time: ['Night'], role: ['Medic', 'Crewman'] }
  expect(filterMatches(matches, filters, [], TODAY).map(({ match }) => match)).toEqual([4])
  expect(filterMatches(matches, filters, ['map', 'time'], TODAY).map(({ match }) => match)).toEqual([4, 3, 1])
})

test('each order is right, and the best K/D counts no deaths as one', () => {
  expect(numbers('', {}, 'Oldest first')).toEqual([1, 2, 3, 4])
  expect(numbers('', {}, 'Most kills')).toEqual([1, 3, 4, 2])
  expect(numbers('', {}, 'Best K/D')).toEqual([3, 4, 2, 1])
})

test('a map is found by its place and its time of day, and a place leaves the time chosen', () => {
  const filters = { ...NO_FILTERS, map: ['Foy'], time: ['Night'], role: ['Medic'] }
  expect(onMap(filters, 'Kursk Day')).toEqual({ ...filters, map: ['Kursk'], time: ['Day'] })
  expect(onMap(filters, 'Kursk')).toEqual({ ...filters, map: ['Kursk'] })
})
