import { isLike, STORED_FIELDS, type ImportReport, type Match, type MatchDifference, type PlayedMatch } from '@hell-let-logged/shared'
import type { History, Move, RoleLevel } from '../history'
import type { WorkbookContents } from '../workbook/read'
import { suspiciousDates } from './dates'

const KEYS: (keyof Match)[] = [...STORED_FIELDS.map(({ id }) => id), 'note']

function differencesOf(here: Match, file: Match, suggestedDate: string | null | undefined): MatchDifference[] {
  return KEYS
    .filter(field => here[field] !== file[field] && !(field === 'date' && here.date === suggestedDate))
    .map(field => ({ match: here.match, field, here: here[field], file: file[field] }))
}

/** Of the values recorded on both sides, a correction changes a few, while two different matches differ in three out of ten or more. */
function areDifferent(here: Match, file: Match): boolean {
  const both = KEYS.filter(field => here[field] !== null && file[field] !== null)
  return both.filter(field => here[field] !== file[field]).length > both.length / 4
}

const played = ({ match, date, map, result }: Match): PlayedMatch => ({ match, date, map, result })

/** Each match here whose number the file gives to another goes where the file has it, or after every other. */
function clashesOf(existing: Match[], file: Match[]) {
  const here = new Map(existing.map(match => [match.match, match]))
  let last = Math.max(0, ...here.keys(), ...file.map(({ match }) => match))
  return file.flatMap((match) => {
    const mine = here.get(match.match)
    if (!mine || !areDifferent(mine, match)) return []
    const same = file.find(other => !here.has(other.match) && isLike(mine, other))
    return [{ here: played(mine), file: played(match), moveTo: same?.match ?? ++last }]
  })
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

/** What the player decided about what the preview asks. */
interface Answers {
  /** The matches whose suspicious date stays as written. */
  keepDates?: Set<number>
  moveClashes?: boolean
}

/** What the file would add to the history already here. Nothing here is ever overwritten. */
export function compare(
  existing: History, file: WorkbookContents, { keepDates, moveClashes = false }: Answers,
): { toAdd: History, moves: Move[], report: ImportReport } {
  const clashes = clashesOf(existing.matches, file.matches)
  const moves = moveClashes ? clashes.map(({ here, moveTo }) => ({ from: here.match, to: moveTo })) : []
  const numbers = new Map(moves.map(({ from, to }) => [from, to]))
  const here = new Map(existing.matches.map((match) => {
    const number = numbers.get(match.match) ?? match.match
    return [number, { ...match, match: number }]
  }))
  const leftOut = new Set(moveClashes ? [] : clashes.map(({ file }) => file.match))
  const dates = new Map(suspiciousDates(file.matches).map(date => [date.match, date]))
  const missing = file.matches.filter(({ match }) => !here.has(match))
  const { toAdd, beside } = compareBeside(existing, file)
  const matches = missing.map((match) => {
    const suggested = keepDates?.has(match.match) ? null : dates.get(match.match)?.suggested
    return suggested ? { ...match, date: suggested } : match
  })
  const days = matches.map(({ date }) => date).toSorted()
  const [from, to] = [days[0], days.at(-1)]
  return {
    toAdd: { ...toAdd, matches },
    moves,
    report: {
      added: missing.length,
      alreadyHere: file.matches.length - missing.length - leftOut.size,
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
        return found && !leftOut.has(match.match) ? differencesOf(found, match, dates.get(match.match)?.suggested) : []
      }),
      clashes,
      beside,
    },
  }
}
