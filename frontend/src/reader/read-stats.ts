import { inconsistencies, type Match, type ScreenFieldId } from '@hell-let-logged/shared'
import { normalise, parsePlayer, parseValue } from './formats'
import { locateGrid } from './grid'
import { readHeader, type Header } from './header'
import { CELLS } from './layout'
import type { Pixels } from './pixels'
import { attempt, readText, toReading, type Reading, type Recognise } from './read-text'
import { settle } from './settle'
import { cutValue, type TextImage } from './value-image'

type NameField = 'nemesis' | 'victim'

export type ScreenFields = Record<Exclude<ScreenFieldId, NameField>, Reading<number>> & Record<NameField, Reading<string>>

export interface StatsReading {
  screen: 'stats'
  fields: ScreenFields
  header: Header
}

const NOBODY = { value: null, confidence: 1, doubtful: false }

async function readPlayer(image: TextImage | null, recognise: Recognise) {
  // Nobody killed the player, or the player nobody: the screen shows a name without a value.
  if (!image) return { name: NOBODY, kills: NOBODY }
  const readings = await attempt(image, recognise, text => parsePlayer(text) ? text : null)
  const players = readings.map(text => text ? parsePlayer(text) : null)
  // Kept apart: a nickname that no two attempts read alike says nothing against its kills.
  const kills = players.map(player => player ? String(player.kills) : null)
  const killsLength = kills.find(text => text !== null)?.length ?? 0
  return {
    name: toReading(settle(readings, image.glyphs), text => parsePlayer(text)?.name ?? null),
    kills: toReading(settle(kills, killsLength), Number),
  }
}

/** Reads the Personal Stats, or returns null when the image does not show them. */
export async function readStats(pixels: Pixels, recognise: Recognise): Promise<StatsReading | null> {
  const shift = locateGrid(pixels)
  if (shift === null) return null

  const fields: Partial<Record<ScreenFieldId, Reading<number> | Reading<string>>> = {}
  for (const { id, type, ...cell } of CELLS) {
    const image = cutValue(pixels, { id, type, ...cell }, shift)
    if (type === 'player') {
      const { name, kills } = await readPlayer(image, recognise)
      fields[id] = name
      fields[id === 'nemesis' ? 'nemesisKills' : 'victimKills'] = kills
    } else {
      fields[id] = await readText(image, recognise, text => normalise(type, text), text => parseValue(type, text))
    }
  }

  const values = Object.fromEntries(Object.entries(fields).map(([id, { value }]) => [id, value])) as Partial<Match>
  for (const id of inconsistencies(values).flatMap(({ fields }) => fields)) {
    const reading = fields[id]
    if (reading) reading.doubtful = true
  }
  return { screen: 'stats', fields: fields as ScreenFields, header: await readHeader(pixels, recognise) }
}
