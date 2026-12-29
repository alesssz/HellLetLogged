import {
  entryOf, inconsistencies, mapsNamed, matchSchema, matchTimeOf, placeOf, ratioFrom, RATIOS, STORED_FIELDS, totalScoreOf,
  type ListEntry, type Lists, type Match, type MatchSummary, type RatioId, type Warning,
} from '@hell-let-logged/shared'
import type { ExperienceReading } from '@/reader/read-experience'
import type { ScoreboardReading } from '@/reader/read-scoreboard'
import type { ScreenshotReading } from '@/reader/read-screenshot'
import type { StatsReading } from '@/reader/read-stats'
import type { Reading } from '@/reader/read-text'
import { formatValue, parseInput, screenNameOf, writeInput } from './format'
import { plain } from './matches'

/** The last two are not part of a match: they follow from it, and are only shown. */
export type Field = keyof Match | 'totalScore' | 'matchTime'

/** The texts in the fields of a form. */
export type Values = Record<Field, string>

const FIELDS: (keyof Match)[] = [...STORED_FIELDS.map(({ id }) => id), 'note']

const forEachField = <Value>(value: (field: keyof Match) => Value) => Object.fromEntries(FIELDS.map(field => [field, value(field)])) as Record<keyof Match, Value>

export const EMPTY: Values = { ...forEachField(() => ''), totalScore: '', matchTime: '' }

/** Nobody types these: they follow from the other fields. */
export const isCalculated = (field: Field) => field in RATIOS || field === 'totalScore' || field === 'matchTime'

const parsed = (values: Values) => forEachField(field => parseInput(field, values[field])) as Partial<Match>

/** The fields with what follows from them. A recorded match keeps its ratios until the values they come from change, as those of the workbook can differ. */
export function completed(values: Values, recorded?: Values): Values {
  const match = parsed(values)
  const text = (field: Field, value: number | null) => writeInput(field, Number.isFinite(value) ? value : null)
  const ratio = (id: RatioId) => recorded && RATIOS[id].from.every(field => values[field] === recorded[field]) ? recorded[id] : text(id, ratioFrom(id, match))
  return {
    ...values,
    kdRatio: ratio('kdRatio'),
    accuracy: ratio('accuracy'),
    totalScore: text('totalScore', totalScoreOf(match)),
    matchTime: text('matchTime', matchTimeOf(match)),
  }
}

export function valuesOf(match: Match): Values {
  const texts = { ...EMPTY, ...forEachField(field => writeInput(field, match[field])) }
  return completed(texts, texts)
}

export function matchFrom(values: Values, lists: Lists): { data?: Match, errors: Partial<Values> } {
  const { data, error } = matchSchema(lists).safeParse(parsed(values))
  return { data, errors: Object.fromEntries(error?.issues.map(({ path, message }) => [path[0], message]) ?? []) }
}

/** Where a ratio on the screen is not the one its values give: one of them was misread. */
export function disagreements(values: Values, read: Partial<Values>): Warning[] {
  const sources = { accuracy: 'shots', kdRatio: 'kills and deaths' }
  return (['kdRatio', 'accuracy'] as const).flatMap((id) => {
    const shown = parseInput(id, read[id] ?? '')
    const broken = inconsistencies({ ...parsed(values), [id]: shown }).find(({ fields }) => fields.includes(id))
    if (!broken) return []
    const message = `${screenNameOf(id)} is ${formatValue(id, shown)} on the screen, but ${formatValue(id, parseInput(id, values[id]))} from these ${sources[id]}`
    return [{ fields: broken.fields, message }]
  })
}

/** The matches come with the latest first. */
export function suggested(matches: MatchSummary[]) {
  return {
    match: writeInput('match', (matches[0]?.match ?? 0) + 1),
    level: writeInput('level', matches.find(({ level }) => level !== null)?.level ?? null),
  }
}

export interface ReadValues {
  values: Partial<Values>
  toCheck: Field[]
  /** The likely answers, where there can be more than one: the times of day of a map, the attackers of an Offensive, the parties of a side, the roles played. */
  choices: Partial<Record<Field, string[]>>
  /** What the screen says, when the lists do not have it. */
  unlisted: Partial<Values>
}

/** The screens of one match. Only the first shows that it is one. */
export interface Screens {
  stats: StatsReading
  scoreboard?: ScoreboardReading
  experience?: ExperienceReading
}

export interface Shot {
  id: string
  takenAt: number
  reading?: ScreenshotReading
}

/** The Personal Stats a scoreboard or an experience goes with: on the same map, with the same score, the nearest in time. */
export function ownerOf({ reading, takenAt }: Shot, shots: Shot[], lists: Lists): string | undefined {
  const mapOf = ({ header: { map } }: ScreenshotReading) => map.value && (mapsNamed(lists.map, map.value)[0] ?? map.value)
  if (!reading || reading.screen === 'stats' || !mapOf(reading)) return undefined
  const score = reading.header.score.value
  return shots
    .filter(({ reading: stats }) => stats?.screen === 'stats' && mapOf(stats) === mapOf(reading) && (!score || score === stats.header.score.value))
    .toSorted((a, b) => Math.abs(a.takenAt - takenAt) - Math.abs(b.takenAt - takenAt))[0]?.id
}

const wordsOf = (text: string) => ` ${plain(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `

/** Servers change what follows their name, and the player ends it with a country: `Iron Orchard - UK`. The latest used come first. */
export function knownServer(name: string, servers: string[]): string | undefined {
  const wordsOfKnown = (server: string) => wordsOf(server.replace(/ - [A-Z][A-Z/ ]*$/, ''))
  const known = servers.filter(server => wordsOf(name).includes(wordsOfKnown(server)))
  return known.toSorted((a, b) => wordsOfKnown(b).length - wordsOfKnown(a).length)[0]
}

/** The side of the Allies has a party for each front: the one most played with on the same map. */
function usualParty(parties: string[], [map = '']: string[], matches: MatchSummary[]): string | undefined {
  const played = Object.groupBy(matches.filter(match => placeOf(match.map) === placeOf(map)), ({ party }) => party)
  return parties.filter(party => played[party]).toSorted((a, b) => (played[b]?.length ?? 0) - (played[a]?.length ?? 0))[0]
}

/** What the screens say of a match. */
export function valuesRead({ stats: { fields, header: { score, side, server, mode, map } }, scoreboard, experience }: Screens, lists: Lists, matches: MatchSummary[]): ReadValues {
  const ofKind = (list: 'type' | 'party', wanted: string | null) =>
    lists[list].filter(({ kind, hidden }) => kind === wanted && !hidden).map(({ name }) => name)
  const roles = experience?.roles.map(({ value }) => entryOf<ListEntry>(lists.role, value ?? '')?.name)
  const choices = {
    map: mapsNamed(lists.map, map.value ?? ''),
    type: ofKind('type', mode.value),
    party: ofKind('party', side.value),
    ...roles && { role: roles.filter(role => role !== undefined) },
  }
  const listed = (reading: Reading<string>, [first, ...others]: string[]) =>
    ({ value: others.length ? null : first ?? null, doubtful: reading.doubtful || !first })

  const known = knownServer(server.value ?? '', matches.flatMap(({ server }) => server ?? []))
  const party = listed(side, choices.party)

  const { squadScore, ...own } = scoreboard?.scores ?? {}
  const sum = Object.values(own).reduce((total, { value }) => total + (value ?? 0), 0)
  const earned = experience?.earned ?? null
  const scores = Object.entries(own).map(([field, reading]) => [field, { ...reading, doubtful: earned === null ? reading.doubtful : sum !== earned }])

  const readings = {
    ...fields,
    result: score,
    // A name that is already known is not misread, here as for a role.
    server: known ? { value: known, doubtful: false } : server,
    map: listed(map, choices.map),
    type: listed(mode, choices.type),
    party: { ...party, value: party.value ?? usualParty(choices.party, choices.map, matches) ?? null },
    ...Object.fromEntries(scores),
    ...squadScore && { squadScore },
    ...experience && { level: experience.level, role: { value: roles?.[0] ?? null, doubtful: !roles?.[0] } },
  }
  const read = Object.entries(readings) as [Field, { value: string | number | null, doubtful: boolean }][]
  const role = experience?.roles[0]?.value
  return {
    values: Object.fromEntries(read.filter(([, { value }]) => value !== null).map(([field, { value }]) => [field, writeInput(field, value)])),
    toCheck: read.filter(([field, { doubtful }]) => doubtful && !isCalculated(field)).map(([field]) => field),
    choices,
    unlisted: {
      ...!choices.map.length && map.value && { map: map.value },
      ...!choices.type.length && mode.value && { type: mode.value },
      ...role && !roles?.[0] && { role },
    },
  }
}
