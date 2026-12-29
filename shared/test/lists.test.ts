import { describe, expect, test } from 'vitest'
import { entryOf, kindOf, listEntrySchema, mapsNamed } from '../src/index'
import { LISTS } from './lists'

describe('maps named on the screen', () => {
  const named = (name: string) => mapsNamed(LISTS.map, name)

  test('are every time of day of that map, except the hidden ones', () => {
    expect(named('KURSK')).toEqual(['Kursk Day', 'Kursk Night'])
  })

  test('include a map without a time of day', () => {
    expect(named('HILL 400')).toEqual(['Hill 400'])
  })

  test('are found without accents or punctuation', () => {
    expect(named('SAINTE MERE EGLISE')).toEqual(['Sainte-Mère-Église Day', 'Sainte-Mère-Église Night'])
  })

  test('are found despite a misread letter', () => {
    expect(named('UTAH BEACK')).toEqual(['Utah Beach Day', 'Utah Beach Night'])
  })

  test('are none for an unknown name', () => {
    expect(named('ATLANTIS')).toEqual([])
    expect(named('')).toEqual([])
    expect(mapsNamed([], 'KURSK')).toEqual([])
  })
})

test('an entry is found however it is written, hidden or not', () => {
  expect(entryOf(LISTS.party, 'usa')?.name).toBe('USA')
  expect(entryOf(LISTS.role, 'Anti Tank')?.name).toBe('Anti-Tank')
  expect(entryOf(LISTS.map, ' sainte-mere-eglise day')?.name).toBe('Sainte-Mère-Église Day')
  expect(entryOf(LISTS.map, 'kursk dusk')?.name).toBe('Kursk Dusk')
  expect(entryOf(LISTS.party, 'Italy')).toBeUndefined()
})

test('an entry says of what kind it is', () => {
  expect(kindOf(LISTS.role, 'Crewman')).toBe('Armor')
  expect(kindOf(LISTS.role, 'Cook')).toBeUndefined()
})

test('a new entry needs a name and one of the kinds of its list', () => {
  expect(listEntrySchema('map').parse({ name: ' Berlin Day ', kind: 'ruins' })).toEqual({ name: 'Berlin Day', kind: 'ruins' })
  for (const entry of [{ name: ' ', kind: 'ruins' }, { name: 'Berlin Day' }, { name: 'Berlin Day', kind: 'Axis' }, { name: 'x'.repeat(61), kind: 'ruins' }]) {
    expect(listEntrySchema('map').safeParse(entry).success).toBe(false)
  }
})
