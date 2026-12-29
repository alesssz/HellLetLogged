import { describe, expect, test } from 'vitest'
import { locateGrid } from '../../src/reader/grid'
import { blankScreen, drawStats } from './screen'

describe('the grid of values', () => {
  test.each([[1920, 1080], [2560, 1440], [3840, 2160]])('is found at %i x %i', (width, height) => {
    expect(locateGrid(drawStats(blankScreen(width, height)))).toBeCloseTo(0, 2)
  })

  test.each([-0.006, 0.006])('is found when its rows are moved by %f of the height', (shift) => {
    const found = locateGrid(drawStats(blankScreen(), shift))
    expect(found).not.toBeNull()
    expect(Math.abs((found ?? 0) - shift)).toBeLessThan(0.002)
  })

  test('is found with a value hidden by something else', () => {
    expect(locateGrid(drawStats(blankScreen(), 0, ['infantryKills']))).not.toBeNull()
  })

  test('is not found on another screen', () => {
    expect(locateGrid(blankScreen())).toBeNull()
  })

  test('is not found on an image that is yellow all over', () => {
    const pixels = blankScreen()
    for (let i = 0; i < pixels.data.length; i += 4) pixels.data.set([223, 208, 123], i)
    expect(locateGrid(pixels)).toBeNull()
  })
})
