import { expect, test } from 'vitest'
import { formatAverage, formatCount, formatInput, formatPeriod, formatValue, labelOf, parseInput, screenNameOf, writeInput } from '../../src/lib/format'

test('values are written as on the game\'s screen', () => {
  expect(formatValue('longestLife', 3442)).toBe('57:22')
  expect(formatValue('longestLife', 3605)).toBe('1:00:05')
  expect(formatValue('accuracy', 0.0859)).toBe('8.59%')
  expect(formatValue('longestKill', 1242)).toBe('1,242 m')
  expect(formatValue('kdRatio', 2)).toBe('2.00')
  expect(formatValue('match', 2718)).toBe('2718')
  expect(formatValue('date', '2026-10-05')).toBe('5 October 2026')
  expect(formatValue('server', 'Iron Orchard #1')).toBe('Iron Orchard #1')
  expect(formatValue('deaths', null)).toBe('empty')
})

test.each([
  ['deaths', 7, '7'], ['longestLife', 3442, '57:22'], ['longestLife', 3605, '1:00:05'], ['accuracy', 0.0859, '8.59'],
  ['kdRatio', 2.6, '2.6'], ['longestKill', 1242, '1242'], ['date', '2026-10-05', '2026-10-05'], ['result', '3-2', '3-2'], ['server', null, ''],
] as const)('a field shows %s %j as %j, and reads it back', (field, value, text) => {
  expect(writeInput(field, value)).toBe(text)
  expect(parseInput(field, text)).toBe(value)
})

test('what is typed can be written in more than one way', () => {
  expect(parseInput('munitionsSpent', '3,545')).toBe(3545)
  expect(parseInput('accuracy', '8,59 %')).toBe(0.0859)
  expect(parseInput('kdRatio', '2,6')).toBe(2.6)
  expect(parseInput('averageLife', '19.11')).toBe(1151)
  expect(parseInput('result', '32')).toBe('3-2')
  expect(parseInput('result', '3 2')).toBe('3-2')
  expect(parseInput('nemesis', '  Pellworm ')).toBe('Pellworm')
})

test.each([['deaths', 'ten'], ['deaths', '1,5'], ['averageLife', '19'], ['averageLife', '1:75']] as const)('%s cannot be %j', (field, text) => {
  expect(parseInput(field, text)).toBeNaN()
})

test('what is typed is shown as on the screen, and what is missing or wrong as a dash', () => {
  expect(formatInput('accuracy', '8,59')).toBe('8.59%')
  expect(formatInput('match', '2718')).toBe('2718')
  expect([formatInput('deaths', ''), formatInput('deaths', 'ten')]).toEqual(['–', '–'])
})

test('an average has one decimal, two below one, and none when it is large or a distance', () => {
  expect([0, 0.04, 0.46, 2.26, 1211.4].map(value => formatAverage('deaths', value))).toEqual(['0', '0.04', '0.46', '2.3', '1,211'])
  expect(formatAverage('accuracy', 0.3996)).toBe('40.0%')
  expect(formatAverage('kdRatio', 2.314)).toBe('2.31')
  expect(formatAverage('longestKill', 161.5)).toBe('162 m')
  expect(formatAverage('averageLife', 249.4)).toBe('4:09')
})

test('a period is a year, or a month', () => {
  expect(['2022', '2022-08'].map(formatPeriod)).toEqual(['2022', 'Aug 2022'])
})

test('one is counted in the singular', () => {
  expect([0, 1, 1200].map(amount => formatCount(amount, 'match', 'matches'))).toEqual(['0 matches', '1 match', '1,200 matches'])
})

test('fields are named as on the game\'s screen', () => {
  expect(['infantryKills', 'atGunKills', 'deploysAtHalfTrack', 'kdRatio', 'vehicleKills', 'accuracy', 'note'].map(field => labelOf(field as 'note'))).toEqual(
    ['Infantry kills', 'AT-gun kills', 'Deploys at half-track', 'K/D ratio', 'Vehicles destroyed', 'Accuracy (%)', 'Note'],
  )
  expect(screenNameOf('accuracy')).toBe('Accuracy')
})
