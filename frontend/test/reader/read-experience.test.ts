import { expect, test } from 'vitest'
import { readExperience } from '../../src/reader/read-experience'
import { blankScreen, countGlyphs, drawExperience } from './screen'

const TEXTS: Record<number, string> = { 1: '+8', 3: '362', 5: 'MEDIC', 6: 'SNIPER', 7: 'TOTAL XP' }
const recognise = (image: Uint8Array) => Promise.resolve({ text: TEXTS[countGlyphs(image)] ?? '', confidence: 90 })

test('the level, and the roles from the one played the most', async () => {
  const { level, roles, earned } = await readExperience(drawExperience(blankScreen(), [6, 5]), recognise) ?? {}
  expect(level?.value).toBe(362)
  expect(roles?.map(({ value }) => value)).toEqual(['SNIPER', 'MEDIC'])
  expect(earned).toBe(16)
})

test('what the roles earned is unknown when one cannot be read', async () => {
  const unsure = async (image: Uint8Array) => countGlyphs(image) === 1 ? { text: '+8', confidence: 20 } : recognise(image)
  expect((await readExperience(drawExperience(blankScreen(), [6]), unsure))?.earned).toBeNull()
})

test('another screen gives nothing', async () => {
  expect(await readExperience(blankScreen(), recognise)).toBeNull()
})
