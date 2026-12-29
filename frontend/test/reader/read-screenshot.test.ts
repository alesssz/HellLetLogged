import { expect, test } from 'vitest'
import { readScreenshot } from '../../src/reader/read-screenshot'
import { blankScreen, countGlyphs, drawExperience, drawScoreboard, drawStats } from './screen'

const recognise = (image: Uint8Array) => Promise.resolve({ text: countGlyphs(image) === 7 ? 'TOTAL XP' : '7', confidence: 90 })

test.each([
  ['stats', drawStats(blankScreen())],
  ['scoreboard', drawScoreboard(blankScreen(), ['row', 'header', 'own', 'row', 'row', 'row', 'row'])],
  ['experience', drawExperience(blankScreen(), [6])],
  [undefined, blankScreen()],
])('each screen is told from the others: %s', async (screen, pixels) => {
  expect((await readScreenshot(pixels, recognise))?.screen).toBe(screen)
})
