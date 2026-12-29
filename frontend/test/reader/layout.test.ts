import { expect, test } from 'vitest'
import { areaOf, SCORE_AREA, TITLE_AREA } from '../../src/reader/layout'

test('a field is found where the screen shows it', () => {
  expect(areaOf('headshots')?.right).toBe(0.9315)
  expect(areaOf('victimKills')).toEqual(areaOf('victim'))
  expect([areaOf('result'), areaOf('map')]).toEqual([SCORE_AREA, TITLE_AREA])
  expect(areaOf('role')).toBeNull()
})
