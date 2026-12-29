import { afterAll, expect, test } from 'vitest'
import { localLanguage } from '../../scripts/local-language'
import { createEngine } from '../../src/reader/engine'
import { normalise } from '../../src/reader/formats'
import { prepare } from '../../src/reader/prepare'

const engine = await createEngine(localLanguage)
afterAll(() => engine.close())

/** A one and two zeros, drawn as a bar and two rings. */
function drawHundred() {
  const [width, height] = [92, 48]
  const ring = (x: number, y: number, centre: number) => {
    const outer = ((x - centre) / 14) ** 2 + ((y - 24) / 20) ** 2
    const inner = ((x - centre) / 8) ** 2 + ((y - 24) / 14) ** 2
    return outer <= 1 && inner >= 1
  }
  const bar = (x: number, y: number) => x >= 12 && x <= 18 && y >= 4 && y <= 44
  const data = Uint8Array.from({ length: width * height }, (_, i) => {
    const [x, y] = [i % width, Math.floor(i / width)]
    return bar(x, y) || ring(x, y, 40) || ring(x, y, 74) ? 0 : 255
  })
  return { data, width, height, glyphs: 3, capHeight: 40 }
}

test('Tesseract reads a prepared image', async () => {
  const { text, confidence } = await engine.recognise(prepare(drawHundred(), { capHeight: 32, stretch: 1, spread: 0 }))
  expect(normalise('count', text)).toBe('100')
  expect(confidence).toBeGreaterThan(50)
})
