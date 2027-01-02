import { expect, test } from 'vitest'
import type { History } from '../../src/history'
import { compare } from '../../src/services/import'
import { readWorkbook } from '../../src/workbook/read'
import { LISTS } from '../../../shared/test/lists'
import { day, lasting, workbook, type Row } from '../workbook'

const read = (file: Buffer) => readWorkbook(file, LISTS)

const NOTHING: History = { matches: [], roleLevels: [], clanTags: [], startedOn: null, hoursPlayed: null, hoursOn: null }

async function importing(rows: Row[], { existing = NOTHING, ...answers }: { existing?: History, keepDates?: Set<number>, moveClashes?: boolean } = {}) {
  return compare(existing, await read(await workbook(rows)), answers)
}

test('a match is read with its formats, and its comment as a note', async () => {
  const { matches: [match] } = await read(await workbook([{ Date: day('2026-03-11'), Server: ' Iron Orchard #1 ', Victim: 1234, comment: 'Twice by a tank' }]))
  expect(match).toMatchObject({
    match: 1, date: '2026-03-11', map: 'Kursk Day', result: '3-2', infantryKills: 10, accuracy: 0.0859, longestLife: 3442,
    server: 'Iron Orchard #1', victim: '1234', note: 'Twice by a tank',
  })
})

test('the data beside the matches is read', async () => {
  expect(await read(await workbook([], { beside: true }))).toMatchObject({
    roleLevels: [{ role: 'Anti-Tank', level: 10, reachedOn: '2021-01-11' }, { role: 'Medic', level: 6, reachedOn: null }],
    clanTags: ['[OWL]', 'MOSS|'], startedOn: '2020-04-19', hoursPlayed: 1180.5,
  })
})

test('the hours played are those of the day of the last match', async () => {
  const file = await read(await workbook([{ Date: day('2026-12-08') }, { Date: day('2026-12-07') }], { beside: true }))
  expect(compare(NOTHING, file, {}).toAdd).toMatchObject({ hoursPlayed: 1180.5, hoursOn: '2026-12-07' })
  expect(compare({ ...NOTHING, hoursPlayed: 1200, hoursOn: '2026-12-20' }, file, {}).toAdd).toMatchObject({ hoursPlayed: null, hoursOn: null })
})

test('a file that is not the workbook is refused with a reason', async () => {
  await expect(read(Buffer.from('not a workbook'))).rejects.toThrow('not an Excel workbook')
  await expect(read(await workbook([], { without: 'Deaths' }))).rejects.toThrow('Deaths')
})

test('fields that were not recorded stay empty, never zero', async () => {
  const { toAdd: { matches: [match] } } = await importing([{ Headshots: null, Server: null, Nemesis: null }])
  expect(match).toMatchObject({ headshots: null, server: null, nemesis: null, note: null })
})

test('lives written as zero were not recorded, and a shortest one of zero was', async () => {
  const lives = (longest: number, shortest: number, average: number): Row => ({ 'Longest Life': lasting(longest), 'Shortest Life': lasting(shortest), 'Average Life': lasting(average) })
  const { toAdd: { matches }, report } = await importing([lives(0, 0, 0), lives(600, 0, 200)])
  expect(matches).toMatchObject([{ longestLife: null, shortestLife: null, averageLife: null }, { longestLife: 600, shortestLife: 0, averageLife: 200 }])
  expect(report.corrected).toEqual([{ where: 'Match 1', message: 'The lives were “0:00:00”, now empty' }])
})

test('a K/D different from kills / deaths is kept', async () => {
  const { toAdd: { matches: [match] }, report } = await importing([{ 'K/D ratio': 7.128 }])
  expect(match?.kdRatio).toBe(7.13)
  expect(report).toMatchObject({ corrected: [], impossible: [] })
})

const played = (...dates: string[]): Row[] => dates.map(date => ({ Date: day(date) }))
const SWAPPED = played('2026-09-26', '2026-09-27', '2026-09-28', '2026-05-10', '2026-05-10', '2026-10-06')

test('dates out of sequence are reported, with day and month swapped when that fits', async () => {
  const { toAdd, report } = await importing(SWAPPED)
  expect(report.suspiciousDates).toEqual([4, 5].map(match => ({
    match, written: '2026-05-10', suggested: '2026-10-05', before: { match: 3, date: '2026-09-28' }, after: { match: 6, date: '2026-10-06' },
  })))
  expect(toAdd.matches.slice(3).map(({ date }) => date)).toEqual(['2026-10-05', '2026-10-05', '2026-10-06'])
})

test('the player can keep a date as written', async () => {
  const { toAdd } = await importing(SWAPPED, { keepDates: new Set([5]) })
  expect(toAdd.matches.slice(3).map(({ date }) => date)).toEqual(['2026-10-05', '2026-05-10', '2026-10-06'])
})

test('a date that cannot be put in order is only reported', async () => {
  const { toAdd, report } = await importing(played('2026-09-27', '2026-09-28', '2025-01-20'))
  expect(report.suspiciousDates).toEqual([{ match: 3, written: '2025-01-20', suggested: null, before: { match: 2, date: '2026-09-28' }, after: null }])
  expect(toAdd.matches[2]?.date).toBe('2025-01-20')
})

test('day and month are not swapped when that does not fit either', async () => {
  for (const date of ['2026-03-02', '2026-05-12']) {
    const { report } = await importing(played('2026-09-27', '2026-09-28', date, '2026-10-06'))
    expect(report.suspiciousDates).toMatchObject([{ match: 3, suggested: null }])
  }
})

test('matches of the same day are in order', async () => {
  expect((await importing(played('2026-09-27', '2026-09-27', '2026-09-28'))).report.suspiciousDates).toEqual([])
})

test('the period of what is added follows the dates used', async () => {
  expect((await importing(SWAPPED)).report.period).toEqual({ from: '2026-09-26', to: '2026-10-06' })
  expect((await importing(SWAPPED, { keepDates: new Set([4]) })).report.period).toEqual({ from: '2026-05-10', to: '2026-10-06' })
  expect((await importing([])).report.period).toBeNull()
})

test('the last match of the file is reported, for the next export to start after it', async () => {
  expect((await importing([{ Match: 5 }, { Match: 9 }, { Match: 7 }])).report.lastMatch).toBe(9)
  expect((await importing([])).report.lastMatch).toBe(0)
})

test('a malformed result and a different case are corrected, and said so', async () => {
  const { toAdd: { matches: [match] }, report } = await importing([{ Result: '0--5', Party: 'usa', Type: 'warfare' }])
  expect(match).toMatchObject({ result: '0-5', party: 'USA', type: 'Warfare' })
  expect(report.corrected).toEqual(['Type was “warfare”, now “Warfare”', 'Party was “usa”, now “USA”', 'Result was “0--5”, now “0-5”'].map(message => ({ where: 'Match 1', message })))
})

test('impossible values are imported as written, and reported', async () => {
  const { toAdd, report } = await importing([{ 'Shots Fired': 0, 'Shots Hit': 31 }, { 'Shots Fired': 0, 'Shots Hit': 0 }])
  expect(toAdd.matches).toHaveLength(2)
  expect(report.impossible).toEqual([{ where: 'Match 1', message: '31 shots hit, but 0 fired' }])
})

test('a match that cannot be read is left out, and the others are not', async () => {
  const { toAdd, report } = await importing([
    { Map: 'Atlantis' }, { Deaths: null }, { 'Infantry Kills': 'ten' }, { Match: 9 }, { Match: 9 }, { Match: null }, { 'Match': 7, 'Shots Fired': -1 },
  ])
  expect(toAdd.matches.map(({ match }) => match)).toEqual([9])
  expect(report.refused).toEqual([
    { where: 'Match 1', message: 'Map: “Atlantis” is not in the list' },
    { where: 'Match 2', message: 'Deaths is missing' },
    { where: 'Match 3', message: 'Infantry Kills: "ten" cannot be read' },
    { where: 'Match 9', message: 'It appears more than once: only the first is used' },
    { where: 'Row 9', message: 'Match is missing' },
    { where: 'Match 7', message: 'Shots Fired: "-1" cannot be read' },
  ])
})

test('names that are not in the lists are counted, and their matches left out', async () => {
  const { toAdd, report } = await importing([{ Map: 'Atlantis' }, { Map: ' Atlantis', Role: 'Cook' }, { Map: 'Kursk Dusk' }])
  expect(toAdd.matches.map(({ match }) => match)).toEqual([3])
  expect(report.unlisted).toEqual([{ list: 'map', name: 'Atlantis', matches: 2 }, { list: 'role', name: 'Cook', matches: 1 }])
  expect(report.refused).toEqual([
    { where: 'Match 1', message: 'Map: “Atlantis” is not in the list' },
    { where: 'Match 2', message: 'Map: “Atlantis” is not in the list. Role: “Cook” is not in the list' },
  ])
})

test('importing the same file again adds nothing and reports nothing', async () => {
  const file = await read(await workbook([...SWAPPED, { Match: 7, Date: day('2026-10-07'), Result: '0--5' }], { beside: true }))
  const first = compare(NOTHING, file, { keepDates: new Set([4]) })
  const again = compare(first.toAdd, file, {})
  expect(again.toAdd).toEqual({ ...NOTHING })
  expect(again.report).toMatchObject({
    added: 0, alreadyHere: 7, corrected: [], suspiciousDates: [], differences: [], beside: { added: [], differences: [] },
  })
})

test('what differs is reported, and never overwritten', async () => {
  const { toAdd } = await importing([{}])
  const [match] = toAdd.matches
  const { toAdd: again, report } = await importing([{ Deaths: 6, Server: 'Iron Orchard #1' }], { existing: { ...NOTHING, matches: match ? [match] : [] } })
  expect(again.matches).toEqual([])
  expect(report.differences).toEqual([
    { match: 1, field: 'deaths', here: 5, file: 6 },
    { match: 1, field: 'server', here: null, file: 'Iron Orchard #1' },
  ])
})

/** Another match altogether, whatever its number. */
const ANOTHER: Row = { 'Date': day('2026-12-28'), 'Map': 'Foy Night', 'Role': 'Sniper', 'Result': '0-5', 'Infantry Kills': 30, 'Deaths': 7 }
const recorded = async (...rows: Row[]): Promise<History> => ({ ...NOTHING, matches: (await importing(rows)).toAdd.matches })

test('a number used by two different matches is reported, and nothing is moved unless the player agrees', async () => {
  const { toAdd, moves, report } = await importing([{}, {}], { existing: await recorded(ANOTHER) })
  expect(report.clashes).toEqual([{
    here: { match: 1, date: '2026-12-28', map: 'Foy Night', result: '0-5' },
    file: { match: 1, date: '2026-01-01', map: 'Kursk Day', result: '3-2' },
    moveTo: 3,
  }])
  expect(report).toMatchObject({ added: 1, alreadyHere: 0, differences: [] })
  expect(toAdd.matches.map(({ match }) => match)).toEqual([2])
  expect(moves).toEqual([])
})

test('the matches in the app move after every other, in their order, and leave their numbers to those in the file', async () => {
  const existing = await recorded(ANOTHER, { ...ANOTHER, Deaths: 8 }, { Match: 9 })
  const { toAdd, moves, report } = await importing([{}, {}, {}], { existing, moveClashes: true })
  expect(moves).toEqual([{ from: 1, to: 10 }, { from: 2, to: 11 }])
  expect(toAdd.matches.map(({ match }) => match)).toEqual([1, 2, 3])
  expect(report).toMatchObject({ added: 3, alreadyHere: 0, differences: [] })
})

test('a match that the file has under another number moves there, and is not added twice', async () => {
  const { toAdd, moves, report } = await importing([{}, ANOTHER, {}], { existing: await recorded(ANOTHER), moveClashes: true })
  expect(moves).toEqual([{ from: 1, to: 2 }])
  expect(toAdd.matches.map(({ match }) => match)).toEqual([1, 3])
  expect(report).toMatchObject({ added: 2, alreadyHere: 1, differences: [] })
})

test('beside the matches, what is missing is added and what differs is reported', async () => {
  const file = await read(await workbook([], { beside: true }))
  const { toAdd, report } = compare({ ...NOTHING, roleLevels: [{ role: 'Medic', level: 7, reachedOn: null }], clanTags: ['[OWL]'], hoursPlayed: 1200 }, file, {})
  expect(toAdd).toEqual({ matches: [], roleLevels: [{ role: 'Anti-Tank', level: 10, reachedOn: '2021-01-11' }], clanTags: ['MOSS|'], startedOn: '2020-04-19', hoursPlayed: null, hoursOn: null })
  expect(report.beside).toEqual({
    added: ['1 role level', '1 clan tag', 'Starting date'],
    differences: ['Medic: level 7 here, level 6 in the file', 'Hours played: 1200 here, 1180.5 in the file'],
  })
})
