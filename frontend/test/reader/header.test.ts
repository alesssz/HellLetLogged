import { expect, test } from 'vitest'
import { readHeader } from '../../src/reader/header'
import { blankScreen, countGlyphs, drawHeader } from './screen'

const recogniser = (texts: Record<number, string>) => (image: Uint8Array) =>
  Promise.resolve({ text: texts[countGlyphs(image)] ?? '', confidence: 90 })

test('the header gives score, side, server, mode and map, as written', async () => {
  const header = await readHeader(drawHeader(blankScreen(), [9, 14]), recogniser({
    3: '4 - 1', 6: 'ALLIES', 9: 'My server', 14: 'WARFARE - KURSK',
  }))
  expect(header.score.value).toBe('4-1')
  expect(header.side.value).toBe('Allies')
  expect(header.server.value).toBe('My server')
  expect(header.mode.value).toBe('Warfare')
  expect(header.map.value).toBe('KURSK')
})

test('the server is missing when the screen shows only mode and map', async () => {
  const header = await readHeader(drawHeader(blankScreen(), [14]), recogniser({ 14: 'OFFENSIVE - KURSK' }))
  expect(header.server.value).toBeNull()
  expect(header.mode.value).toBe('Offensive')
})

test('what cannot be read is empty and doubtful', async () => {
  const header = await readHeader(blankScreen(), recogniser({}))
  expect(header.score).toEqual({ value: null, confidence: 0, doubtful: true })
  expect(header.side).toEqual({ value: null, confidence: 0, doubtful: true })
  expect(header.map.value).toBeNull()
})

test('the name of the Allies beside the score is not taken for a title', async () => {
  const pixels = drawHeader(blankScreen(), [9, 14])
  for (let y = 36; y <= 78; y++) {
    for (let x = 1060; x <= 1202; x++) pixels.data.set([230, 230, 230], (y * pixels.width + x) * 4)
  }
  const header = await readHeader(pixels, recogniser({ 9: 'My server', 14: 'WARFARE - KURSK' }))
  expect(header.server.value).toBe('My server')
  expect(header.mode.value).toBe('Warfare')
})
