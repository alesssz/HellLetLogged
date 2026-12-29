import { fieldsFrom } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { readStats } from '../../src/reader/read-stats'
import { blankScreen, countGlyphs, drawStats, fakeText } from './screen'

const recognise = (image: Uint8Array) => Promise.resolve({ text: fakeText(image), confidence: 90 })

test('a screenshot gives a value for each field of the screen', async () => {
  const reading = await readStats(drawStats(blankScreen()), recognise)
  expect(Object.keys(reading?.fields ?? {}).sort()).toEqual(fieldsFrom('screen').map(field => field.id).sort())
  expect(reading?.fields.headshots).toEqual({ value: 7, confidence: 1, doubtful: false })
  expect(reading?.fields.longestKill.value).toBe(12)
  expect(reading?.fields.averageLife.value).toBe(1151)
  expect(reading?.fields.nemesis.value).toBe('Vera')
  expect(reading?.fields.nemesisKills.value).toBe(9)
})

test('an image that is not Personal Stats gives nothing', async () => {
  expect(await readStats(blankScreen(), recognise)).toBeNull()
})

test('a value the recogniser is unsure of is empty and doubtful', async () => {
  const unsure = (image: Uint8Array) => Promise.resolve({ text: fakeText(image), confidence: countGlyphs(image) === 1 ? 20 : 90 })
  const reading = await readStats(drawStats(blankScreen()), unsure)
  expect(reading?.fields.headshots).toEqual({ value: null, confidence: 0, doubtful: true })
})

test('a value hidden on the screen is empty, never zero', async () => {
  const reading = await readStats(drawStats(blankScreen(), 0, ['infantryKills']), recognise)
  expect(reading?.fields.infantryKills).toEqual({ value: null, confidence: 0, doubtful: true })
})

test('a match without a nemesis has nothing to check', async () => {
  const screen = drawStats(blankScreen(), 0, ['nemesis'])
  const { nemesis, nemesisKills, victim } = (await readStats(screen, recognise))?.fields ?? {}
  expect([nemesis, nemesisKills]).toEqual(Array(2).fill({ value: null, confidence: 1, doubtful: false }))
  expect(victim?.value).toBe('Vera')
})

test('values that contradict each other are doubtful even when read with confidence', async () => {
  const reading = await readStats(drawStats(blankScreen()), recognise)
  expect(reading?.fields.kdRatio).toEqual({ value: 4.75, confidence: 1, doubtful: true })
  expect(reading?.fields.deaths.doubtful).toBe(true)
})
