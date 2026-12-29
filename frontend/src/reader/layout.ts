import type { ScreenFieldId } from '@hell-let-logged/shared'
import type { NumericType } from './formats'

/**
 * Where the game draws each value, as fractions of a 16:9 screen. If an update
 * moves something, this is the only file to change.
 */
export interface Cell {
  /** The field the cell fills; for a player, the one with the name. */
  id: ScreenFieldId
  type: NumericType | 'player'
  /** Values are aligned to the right. */
  left: number
  right: number
  middle: number
}

export interface Area {
  left: number
  right: number
  top: number
  bottom: number
}

/** Height of a capital letter or a digit, as a fraction of the screen's. */
export const VALUE_HEIGHT = 0.012
export const SCORE_HEIGHT = 0.052
export const SIDE_HEIGHT = 0.036
export const TITLE_HEIGHT = 0.009

export const SCORE_AREA: Area = { left: 0.455, right: 0.545, top: 0.029, bottom: 0.093 }
/** The player's own side: the game always puts it on the left, in blue. */
export const SIDE_AREA: Area = { left: 0.36, right: 0.452, top: 0.029, bottom: 0.081 }
/** Server, mode and map, in the top right corner: past the name of the other side, which ends at 0.63. */
export const TITLE_AREA: Area = { left: 0.64, right: 0.997, top: 0.006, bottom: 0.05 }

const COLUMNS = [
  { left: 0.2, right: 0.2775 },
  { left: 0.36, right: 0.494 },
  { left: 0.58, right: 0.7125 },
  { left: 0.8, right: 0.9315 },
]

type Entry = ScreenFieldId | [ScreenFieldId, Cell['type']]

const ROWS: [middle: number, ...entries: Entry[]][] = [
  [0.2375, 'infantryKills', 'commanderKills', 'officerKills', 'headshots'],
  [0.2778, 'teamKills', ['longestKill', 'distance'], ['longestHeadshot', 'distance'], 'deaths'],
  [0.3181, 'artilleryDeaths', ['nemesis', 'player'], ['victim', 'player'], ['accuracy', 'percent']],
  [0.3583, ['kdRatio', 'ratio'], 'killStreak', ['longestLife', 'duration'], ['shortestLife', 'duration']],
  [0.3986, ['averageLife', 'duration'], 'vehicleKills', 'killsInVehicle', 'roadkills'],
  [0.472, 'artilleryKills', 'atGunKills', 'meleeKills', 'grenadeKills'],
  [0.512, 'mineKills', 'satchelKills', 'meleeDeaths', 'shotsFired'],
  [0.5521, 'shotsHit', 'grenadesThrown'],
  [0.6257, 'sectorCaptures', 'revives', 'timesRevived', 'bandagesUsed'],
  [0.6657, 'suppliesDelivered', 'structuresBuilt', 'nodesBuilt', 'atGunsBuilt'],
  [0.7058, 'structuresDestroyed', 'outpostsDestroyed', 'garrisonsDestroyed', 'munitionsSpent'],
  [0.7465, 'fuelSpent', 'manpowerSpent', 'abilitiesUsed'],
  [0.8192, 'timesGivenUp', 'timesBandaged', 'deploysAtBase', 'deploysAtGarrison'],
  [0.8595, 'deploysAtOutpost', 'deploysAtAirhead', 'deploysAtHalfTrack'],
]

export const CELLS: Cell[] = ROWS.flatMap(([middle, ...entries]) => entries.map((entry, index) => {
  const [id, type] = Array.isArray(entry) ? entry : [entry, 'count' as const]
  const column = COLUMNS[index]
  if (!column) throw new Error(`No column for ${id}`)
  return { id, type, ...column, middle }
}))

/** The player's half of the scoreboard, where no name or number reaches: only the shade of each row. */
export const ROW_STRIP: Area = { left: 0.2188, right: 0.2578, top: 0.222, bottom: 0.888 }
/** The four scores, in a row of the scoreboard as in the header of a squad. */
export const SCORE_COLUMNS = [
  { id: 'killScore', left: 0.2637, right: 0.3027 },
  { id: 'attackScore', left: 0.3027, right: 0.341 },
  { id: 'defenceScore', left: 0.341, right: 0.3793 },
  { id: 'supportScore', left: 0.3793, right: 0.4238 },
] as const

/** Where the experience says TOTAL XP. */
export const EXPERIENCE_TITLE_AREA: Area = { left: 0.375, right: 0.4515, top: 0.478, bottom: 0.508 }
export const EXPERIENCE_TITLE_HEIGHT = 0.0165
/** Between the two ends of the ring, which is yellow too. */
export const LEVEL_AREA: Area = { left: 0.4797, right: 0.5203, top: 0.413, bottom: 0.46 }
export const LEVEL_HEIGHT = 0.0355
/** The names of the roles, one below the other. */
export const ROLES_AREA: Area = { left: 0.4375, right: 0.5254, top: 0.69, bottom: 0.93 }
/** What each role earned, on the line of its name. */
export const ROLE_VALUES = { left: 0.545, right: 0.579 }

/** Where the Personal Stats show a field, its name included. Null for what they do not show. */
export function areaOf(field: string): Area | null {
  if (field === 'result') return SCORE_AREA
  if (field === 'party') return SIDE_AREA
  if (field === 'server' || field === 'map' || field === 'type') return TITLE_AREA
  const id = field === 'nemesisKills' ? 'nemesis' : field === 'victimKills' ? 'victim' : field
  const cell = CELLS.find(cell => cell.id === id)
  return cell ? { left: cell.right - 0.21, right: cell.right, top: cell.middle - 0.02, bottom: cell.middle + 0.02 } : null
}
