import { expect, test } from 'vitest'
import { matchSchema } from '../src'
import { LISTS } from './lists'
import { match } from './match'

const schema = matchSchema(LISTS)

const errorsOf = (changes: object) => {
  const { error } = schema.safeParse({ ...match(), ...changes })
  return error?.issues.map(({ path, message }) => [path[0], message])
}

test('a match with only what is required is accepted, and the rest stays empty', () => {
  expect(schema.parse(match())).toEqual(match())
  expect(errorsOf({ longestLife: 3442, accuracy: 0.0859, kdRatio: 25, nemesis: 'Pellworm', note: 'Twice by a tank' })).toBeUndefined()
})

test.each([-1, 1.5, '7', NaN, 3_000_000_000])('%j is not a number of deaths', (deaths) => {
  expect(errorsOf({ deaths })).toEqual([['deaths', 'Enter a whole number, zero or more']])
})

test('a value every match needs cannot be missing', () => {
  expect(errorsOf({ deaths: null, map: null })).toEqual([['map', 'Needed'], ['deaths', 'Needed']])
})

test('a map, a type, a party and a role must be in their list', () => {
  expect(errorsOf({ map: 'Atlantis', type: 'warfare', party: 'Italy', role: 'Cook' })).toEqual(
    ['map', 'type', 'party', 'role'].map(field => [field, 'Choose from the list']),
  )
})

test('a hidden entry is still right for the matches that have it', () => {
  expect(errorsOf({ map: 'Kursk Dusk' })).toBeUndefined()
})

test.each(['5', '3-', '0--5', '6-0', '-1-2'])('%j is not a result', (result) => {
  expect(errorsOf({ result })).toEqual([['result', 'Write it like 3-2, your score first']])
})

test('percentages, ratios, dates and texts have limits of their own', () => {
  expect(errorsOf({ accuracy: 1.2, kdRatio: -1, date: '2026-02-30', server: 'x'.repeat(201) })).toEqual([
    ['date', 'Enter a date'], ['accuracy', 'Enter a percentage, from 0 to 100'], ['kdRatio', 'Enter a number, zero or more'],
    ['server', 'Use at most 200 characters'],
  ])
})

test('an unknown field is refused', () => {
  expect(schema.safeParse({ ...match(), won: 1 }).success).toBe(false)
})
