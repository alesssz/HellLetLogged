import { expect, test } from 'vitest'
import { readScoreboard } from '../../src/reader/read-scoreboard'
import { blankScreen, countGlyphs, drawScoreboard } from './screen'

const recognise = (image: Uint8Array) => Promise.resolve({ text: countGlyphs(image) === 1 ? '7' : '25', confidence: 90 })
const sure = (value: number) => ({ value, confidence: 1, doubtful: false })

test('the scores are those of the player, and of the squad above them', async () => {
  const screen = drawScoreboard(blankScreen(), ['row', 'header', 'row', 'header', 'row', 'row', 'own', 'row', 'header', 'row', 'row'])
  const { scores, areas } = await readScoreboard(screen, recognise) ?? {}
  expect(scores).toEqual({ killScore: sure(7), attackScore: sure(7), defenceScore: sure(7), supportScore: sure(7), squadScore: sure(100) })
  expect(areas?.killScore?.top).toBeGreaterThan(areas?.squadScore?.bottom ?? 1)
})

test('without the header of the squad only its score is missing', async () => {
  const { scores } = await readScoreboard(drawScoreboard(blankScreen(), ['row', 'row', 'own', 'row', 'row', 'row', 'row', 'row']), recognise) ?? {}
  expect(scores?.killScore).toEqual(sure(7))
  expect(scores?.squadScore).toEqual({ value: null, confidence: 0, doubtful: true })
})

test('a scoreboard scrolled away from the player gives nothing', async () => {
  expect(await readScoreboard(drawScoreboard(blankScreen(), ['header', 'row', 'header', 'row', 'row', 'row']), recognise)).toBeNull()
  expect(await readScoreboard(blankScreen(), recognise)).toBeNull()
})
