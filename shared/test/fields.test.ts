import { describe, expect, test } from 'vitest'
import { FIELDS, fieldsFrom } from '../src/index'

describe('match fields', () => {
  test('are the 74 columns of the workbook, from first to last', () => {
    expect(FIELDS).toHaveLength(74)
    expect(FIELDS[0].header).toBe('Match')
    expect(FIELDS.at(-1)?.header).toBe('Mach Time')
  })

  test('have unique ids and headers', () => {
    expect(new Set(FIELDS.map(field => field.id)).size).toBe(74)
    expect(new Set(FIELDS.map(field => field.header)).size).toBe(74)
  })

  test.each([
    ['screen', 54],
    ['header', 5],
    ['scoreboard', 5],
    ['experience', 2],
    ['app', 2],
    ['calculated', 6],
  ] as const)('come from the %s in the expected number', (source, count) => {
    expect(fieldsFrom(source)).toHaveLength(count)
  })

  test('from the screen keep the order in which the screen shows them', () => {
    const ids = fieldsFrom('screen').map(field => field.id)
    expect(ids.slice(0, 4)).toEqual(['infantryKills', 'commanderKills', 'officerKills', 'headshots'])
    expect(ids.at(-1)).toBe('deploysAtHalfTrack')
  })

  test('require only what identifies a match and its basic outcome', () => {
    expect(FIELDS.filter(field => field.required).map(field => field.id)).toEqual([
      'match', 'date', 'map', 'type', 'party', 'role', 'result', 'infantryKills', 'deaths',
    ])
  })
})
