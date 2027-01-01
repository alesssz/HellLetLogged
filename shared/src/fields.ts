/**
 * Where the value of a field comes from: `screen` is the Personal Stats table,
 * `header` the line above it, `scoreboard` and `experience` the other two
 * screens at the end of a match, `app` a suggestion the player can change.
 */
export type FieldSource = 'screen' | 'header' | 'scoreboard' | 'experience' | 'app' | 'calculated'

/** `distance` is in metres, `duration` in seconds, `percent` a fraction of 1. */
export type FieldType =
  | 'count' | 'distance' | 'duration' | 'percent' | 'ratio'
  | 'text' | 'date' | 'choice' | 'result'

export interface FieldDefinition {
  id: string
  /** The column's name in the workbook, its misspellings included: import and export rely on it. */
  header: string
  type: FieldType
  source: FieldSource
  /** Older matches lack many fields, so only what every match has can be required. */
  required: boolean
}

function field<const Id extends string, const Type extends FieldType, const Source extends FieldSource, const Required extends boolean = false>(
  id: Id, header: string, type: Type, source: Source, required = false as Required,
) {
  return { id, header, type, source, required }
}

/** In the order of the workbook's columns, which the export must keep. */
export const FIELDS = [
  field('match', 'Match', 'count', 'app', true),
  field('date', 'Date', 'date', 'app', true),
  field('map', 'Map', 'choice', 'header', true),
  field('type', 'Type', 'choice', 'header', true),
  field('level', 'Level', 'count', 'experience'),
  field('party', 'Party', 'choice', 'header', true),
  field('role', 'Role', 'choice', 'experience', true),
  field('category', 'Category', 'choice', 'calculated'),
  field('result', 'Result', 'result', 'header', true),
  field('infantryKills', 'Infantry Kills', 'count', 'screen', true),
  field('commanderKills', 'Commander Kills', 'count', 'screen'),
  field('officerKills', 'Officer Kills', 'count', 'screen'),
  field('headshots', 'Headshots', 'count', 'screen'),
  field('teamKills', 'Team Kills', 'count', 'screen'),
  field('longestKill', 'Longest Kill', 'distance', 'screen'),
  field('longestHeadshot', 'Longest Headshot', 'distance', 'screen'),
  field('deaths', 'Deaths', 'count', 'screen', true),
  field('artilleryDeaths', 'Artillery Deaths', 'count', 'screen'),
  field('nemesis', 'Nemesis', 'text', 'screen'),
  field('nemesisKills', 'Nem_kill', 'count', 'screen'),
  field('victim', 'Victim', 'text', 'screen'),
  field('victimKills', 'Vic_kill', 'count', 'screen'),
  field('accuracy', 'Accuracy', 'percent', 'screen'),
  field('kdRatio', 'K/D ratio', 'ratio', 'screen'),
  field('killStreak', 'Kill Streak', 'count', 'screen'),
  field('longestLife', 'Longest Life', 'duration', 'screen'),
  field('shortestLife', 'Shortest Life', 'duration', 'screen'),
  field('averageLife', 'Average Life', 'duration', 'screen'),
  field('vehicleKills', 'Vehicle Kills', 'count', 'screen'),
  field('killsInVehicle', 'Kills in Vehicle', 'count', 'screen'),
  field('roadkills', 'Roadkills', 'count', 'screen'),
  field('artilleryKills', 'Artillery Kills', 'count', 'screen'),
  field('atGunKills', 'AT-Gun Kills', 'count', 'screen'),
  field('meleeKills', 'Melee Kills', 'count', 'screen'),
  field('grenadeKills', 'Grenade Kills', 'count', 'screen'),
  field('mineKills', 'Mine Kills', 'count', 'screen'),
  field('satchelKills', 'Satchel Kills', 'count', 'screen'),
  field('meleeDeaths', 'Melee Deaths', 'count', 'screen'),
  field('shotsFired', 'Shots Fired', 'count', 'screen'),
  field('shotsHit', 'Shots Hit', 'count', 'screen'),
  field('grenadesThrown', 'Grenades Thrown', 'count', 'screen'),
  field('sectorCaptures', 'Sector Captures', 'count', 'screen'),
  field('revives', 'Revives', 'count', 'screen'),
  field('timesRevived', 'Times Revived', 'count', 'screen'),
  field('bandagesUsed', 'Bandages Used', 'count', 'screen'),
  field('suppliesDelivered', 'Supplies Delivered', 'count', 'screen'),
  field('structuresBuilt', 'Structures Built', 'count', 'screen'),
  field('nodesBuilt', 'Nodes Built', 'count', 'screen'),
  field('atGunsBuilt', 'AT-Gun Built', 'count', 'screen'),
  field('structuresDestroyed', 'Structures Destroyed', 'count', 'screen'),
  field('outpostsDestroyed', 'Outposts Destroyed', 'count', 'screen'),
  field('garrisonsDestroyed', 'Garrisons Destroyed', 'count', 'screen'),
  field('munitionsSpent', 'Munitions Spent', 'count', 'screen'),
  field('fuelSpent', 'Fuel Spent', 'count', 'screen'),
  field('manpowerSpent', 'Manpower Spent', 'count', 'screen'),
  field('abilitiesUsed', 'Abilities Used', 'count', 'screen'),
  field('timesGivenUp', 'Times Given Up', 'count', 'screen'),
  field('timesBandaged', 'Times Bandaged', 'count', 'screen'),
  field('deploysAtBase', 'Deploys at base', 'count', 'screen'),
  field('deploysAtGarrison', 'Deploys at garrison', 'count', 'screen'),
  field('deploysAtOutpost', 'Deploys at OP', 'count', 'screen'),
  field('deploysAtAirhead', 'Deploys at Airhead', 'count', 'screen'),
  field('deploysAtHalfTrack', 'Deploys at Half-Track', 'count', 'screen'),
  field('killScore', 'Kill Score', 'count', 'scoreboard'),
  field('attackScore', 'Attack Score', 'count', 'scoreboard'),
  field('defenceScore', 'Defence Score', 'count', 'scoreboard'),
  field('supportScore', 'Support Score', 'count', 'scoreboard'),
  field('totalScore', 'Total Score', 'count', 'calculated'),
  field('squadScore', 'Squad Score', 'count', 'scoreboard'),
  field('won', 'Won', 'count', 'calculated'),
  field('lost', 'Lost', 'count', 'calculated'),
  field('efficiency', 'Efficiency', 'percent', 'calculated'),
  field('server', 'Server', 'text', 'header'),
  field('matchTime', 'Mach Time', 'duration', 'calculated'),
] as const satisfies readonly FieldDefinition[]

type Field = typeof FIELDS[number]

export type StoredField = Exclude<Field, { source: 'calculated' }>
export type ScreenFieldId = Extract<Field, { source: 'screen' }>['id']

export function fieldsFrom<Source extends FieldSource>(source: Source) {
  return FIELDS.filter((field): field is Extract<Field, { source: Source }> => field.source === source)
}

/** Calculated fields are not stored: they always follow from the others. */
export const STORED_FIELDS = FIELDS.filter((field): field is StoredField => field.source !== 'calculated')

type ValueOf<Type extends FieldType> = Type extends 'text' | 'date' | 'choice' | 'result' ? string : number

/** A match as stored: dates as `2026-12-31`, results as `5-0`, the player's score first. Null was not recorded. */
export type Match = {
  [F in StoredField as F['id']]: F['required'] extends true ? ValueOf<F['type']> : ValueOf<F['type']> | null
} & { note: string | null }

export const MATCH_FIELDS = [...STORED_FIELDS.map(({ id }) => id), 'note'] as const

export const SUMMARY_FIELDS = [
  'match', 'date', 'map', 'type', 'level', 'party', 'role', 'result', 'infantryKills', 'deaths', 'nemesis', 'victim', 'server',
] as const satisfies readonly (keyof Match)[]

/** What the list of matches shows and searches, and what a new match is compared with. */
export type MatchSummary = Pick<Match, typeof SUMMARY_FIELDS[number]>
