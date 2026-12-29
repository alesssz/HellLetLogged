import { STORED_FIELDS, type Match } from '../src'

const EMPTY = Object.fromEntries([...STORED_FIELDS.map(({ id }) => [id, null]), ['note', null]]) as Match

/** An invented match, with only what is required and the values given. */
export const match = (changes: Partial<Match> = {}): Match => ({
  ...EMPTY, match: 1, date: '2026-10-01', map: 'Kursk Day', type: 'Warfare', party: 'USA', role: 'Medic', result: '3-2', infantryKills: 60, deaths: 4, ...changes,
})
