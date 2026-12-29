import { expect, test } from 'vitest'
import { CELLS } from '../../src/reader/layout'
import { RECIPES, prepare } from '../../src/reader/prepare'
import { cutValue } from '../../src/reader/value-image'
import { blankScreen, countGlyphs, drawStats } from './screen'

const screen = drawStats(blankScreen())

function cell(id: string) {
  const found = CELLS.find(cell => cell.id === id)
  if (!found) throw new Error(`No cell for ${id}`)
  return found
}

test('a value is cut out with the number of its characters', () => {
  expect(cutValue(screen, cell('longestLife'), 0)?.glyphs).toBe(5)
  expect(cutValue(screen, cell('infantryKills'), 0)?.glyphs).toBe(1)
})

test('a digit of the first column is whole on a PC, where it ends further right', () => {
  const pixels = blankScreen(2560, 1440)
  const { middle } = cell('deploysAtOutpost')
  for (let y = Math.round(middle * 1440) - 8; y <= Math.round(middle * 1440) + 8; y++) {
    for (let x = 701; x <= 710; x++) pixels.data.set([223, 208, 123], (y * 2560 + x) * 4)
  }
  expect(cutValue(pixels, cell('deploysAtOutpost'), 0)?.width).toBe(12)
})

test('there is nothing to cut where the screen shows no value', () => {
  expect(cutValue(blankScreen(), cell('infantryKills'), 0)).toBeNull()
})

test('every recipe keeps all the characters, dark on white', () => {
  const value = cutValue(screen, cell('longestLife'), 0)
  expect(value).not.toBeNull()
  if (!value) return
  for (const recipe of RECIPES) {
    expect(countGlyphs(prepare(value, recipe))).toBe(5)
  }
})
