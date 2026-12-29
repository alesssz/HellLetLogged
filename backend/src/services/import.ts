import { STORED_FIELDS, type ImportReport, type Match, type MatchDifference } from '@hell-let-logged/shared'
import type { History, RoleLevel } from '../history'
import type { WorkbookContents } from '../workbook/read'
import { suspiciousDates } from './dates'

const KEYS: (keyof Match)[] = [...STORED_FIELDS.map(({ id }) => id), 'note']

function differencesOf(here: Match, file: Match, suggestedDate: string | null | undefined): MatchDifference[] {
  return KEYS
    .filter(field => here[field] !== file[field] && !(field === 'date' && here.date === suggestedDate))
    .map(field => ({ match: here.match, field, here: here[field], file: file[field] }))
}

const count = (items: unknown[], name: string) => items.length ? [`${items.length} ${name}${items.length > 1 ? 's' : ''}`] : []
const levelOf = ({ level, reachedOn }: RoleLevel) => `level ${level}${reachedOn ? ` on ${reachedOn}` : ''}`

function compareBeside(existing: History, file: History) {
  const levelsHere = new Map(existing.roleLevels.map(item => [item.role, item]))
  const roleLevels = file.roleLevels.filter(({ role }) => !levelsHere.has(role))
  const clanTags = file.clanTags.filter(tag => !existing.clanTags.includes(tag))
  const missing = <Key extends 'startedOn' | 'hoursPlayed'>(key: Key) => existing[key] === null ? file[key] : null
  const startedOn = missing('startedOn')
  const hoursPlayed = missing('hoursPlayed')
  const differs = (name: string, here: string | number | null, there: string | number | null) =>
    here !== null && there !== null && here !== there ? [`${name}: ${here} here, ${there} in the file`] : []
  return {
    toAdd: { roleLevels, clanTags, startedOn, hoursPlayed },
    beside: {
      added: [
        ...count(roleLevels, 'role level'), ...count(clanTags, 'clan tag'),
        ...startedOn === null ? [] : ['Starting date'], ...hoursPlayed === null ? [] : ['Hours played'],
      ],
      differences: [
        ...file.roleLevels.flatMap((item) => {
          const here = levelsHere.get(item.role)
          return here ? differs(item.role, levelOf(here), levelOf(item)) : []
        }),
        ...differs('Starting date', existing.startedOn, file.startedOn),
        ...differs('Hours played', existing.hoursPlayed, file.hoursPlayed),
      ],
    },
  }
}

/** What the file would add to the history already here. Nothing here is ever overwritten. */
export function compare(existing: History, file: WorkbookContents, keepDates: number[]): { toAdd: History, report: ImportReport } {
  const here = new Map(existing.matches.map(match => [match.match, match]))
  const dates = new Map(suspiciousDates(file.matches).map(date => [date.match, date]))
  const missing = file.matches.filter(({ match }) => !here.has(match))
  const { toAdd, beside } = compareBeside(existing, file)
  const matches = missing.map((match) => {
    const suggested = keepDates.includes(match.match) ? null : dates.get(match.match)?.suggested
    return suggested ? { ...match, date: suggested } : match
  })
  const days = matches.map(({ date }) => date).toSorted()
  const [from, to] = [days[0], days.at(-1)]
  return {
    toAdd: { ...toAdd, matches },
    report: {
      added: missing.length,
      alreadyHere: file.matches.length - missing.length,
      lastMatch: Math.max(0, ...file.matches.map(({ match }) => match)),
      period: from && to ? { from, to } : null,
      refused: file.refused,
      unlisted: file.unlisted,
      corrected: file.corrected.filter(({ match }) => !here.has(match)).map(({ where, message }) => ({ where, message })),
      impossible: missing
        .filter(({ shotsHit, shotsFired }) => (shotsHit ?? 0) > (shotsFired ?? Infinity))
        .map(({ match, shotsHit, shotsFired }) => ({ where: `Match ${match}`, message: `${shotsHit} shots hit, but ${shotsFired} fired` })),
      suspiciousDates: missing.flatMap(({ match }) => dates.get(match) ?? []),
      differences: file.matches.flatMap((match) => {
        const found = here.get(match.match)
        return found ? differencesOf(found, match, dates.get(match.match)?.suggested) : []
      }),
      beside,
    },
  }
}
