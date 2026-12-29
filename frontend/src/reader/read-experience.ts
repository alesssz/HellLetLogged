import { normalise, parseValue } from './formats'
import { readHeader, type Header } from './header'
import {
  EXPERIENCE_TITLE_AREA, EXPERIENCE_TITLE_HEIGHT, LEVEL_AREA, LEVEL_HEIGHT, ROLE_VALUES, ROLES_AREA, VALUE_HEIGHT, type Area,
} from './layout'
import { neutralInk, valueInk, type Pixels } from './pixels'
import { readText, type Reading, type Recognise } from './read-text'
import { cutText, textLines } from './value-image'

export interface ExperienceReading {
  screen: 'experience'
  level: Reading<number>
  /** As written, from the one played the most. */
  roles: Reading<string>[]
  /** By all the roles together, which is the sum of the player's four scores. Null when not every role could be read. */
  earned: number | null
  areas: Partial<Record<string, Area>>
  header: Header
}

const count = (text: string) => normalise('count', text.replace(/^\+/, ''))

/** Reads the experience earned in a match, or returns null when the image does not show it. */
export async function readExperience(pixels: Pixels, recognise: Recognise): Promise<ExperienceReading | null> {
  const title = cutText(pixels, EXPERIENCE_TITLE_AREA, { ink: neutralInk, capHeight: EXPERIENCE_TITLE_HEIGHT, maxGap: 0.03 })
  const { value: found } = await readText(title, recognise, text => /^TOTAL\s*XP$/.test(text) ? text : null, text => text)
  if (!found) return null

  const levelImage = cutText(pixels, LEVEL_AREA, { ink: valueInk, capHeight: LEVEL_HEIGHT, maxGap: 0.03 })
  const roles: Reading<string>[] = []
  let earned: number | null = 0
  const lines = textLines(pixels, ROLES_AREA, neutralInk, VALUE_HEIGHT)
  for (const line of lines) {
    const name = cutText(pixels, line, { ink: neutralInk, capHeight: VALUE_HEIGHT, maxGap: 0.015 })
    const value = cutText(pixels, { ...line, ...ROLE_VALUES }, { ink: valueInk, capHeight: VALUE_HEIGHT, maxGap: 0.012 })
    roles.push(await readText(name, recognise, text => text || null, text => text))
    const { value: experience } = await readText(value, recognise, count, text => parseValue('count', text))
    earned = earned === null || experience === null ? null : earned + experience
  }
  return {
    screen: 'experience',
    level: await readText(levelImage, recognise, count, text => parseValue('count', text)),
    roles,
    earned: roles.length ? earned : null,
    areas: { level: LEVEL_AREA, ...lines[0] && { role: lines[0] } },
    header: await readHeader(pixels, recognise),
  }
}
