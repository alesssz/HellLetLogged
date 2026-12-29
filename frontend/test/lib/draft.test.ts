import type { Lists, MatchSummary } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { LISTS } from '../../../shared/test/lists'
import { match } from '../../../shared/test/match'
import { completed, disagreements, EMPTY, knownServer, matchFrom, ownerOf, suggested, valuesOf, valuesRead as valuesOfScreens, type Screens } from '../../src/lib/draft'
import type { ExperienceReading } from '../../src/reader/read-experience'
import type { ScoreboardReading } from '../../src/reader/read-scoreboard'
import type { StatsReading } from '../../src/reader/read-stats'
import type { Reading } from '../../src/reader/read-text'

const sure = <Value>(value: Value): Reading<Value> => ({ value, confidence: 1, doubtful: false })
const nothing = { value: null, confidence: 0, doubtful: true }

const reading = (header: Partial<StatsReading['header']> = {}, fields = {}) => ({
  screen: 'stats',
  fields: { deaths: sure(4), longestLife: sure(3442), headshots: nothing, ...fields },
  header: { score: sure('2-3'), side: sure('Allies'), server: sure('Iron Orchard #1'), mode: sure('Warfare'), map: sure('HILL 400'), ...header },
}) as unknown as StatsReading

const scoreboard = (header = {}) => ({
  screen: 'scoreboard',
  scores: { killScore: sure(56), attackScore: sure(120), defenceScore: sure(480), supportScore: sure(0), squadScore: sure(5783) },
  header: { ...reading().header, ...header },
}) as unknown as ScoreboardReading

const experience = (...roles: string[]) => ({
  screen: 'experience', level: sure(362), roles: roles.map(sure), earned: 656, header: { ...reading().header, score: nothing, side: nothing },
}) as unknown as ExperienceReading

const valuesRead = (stats: StatsReading, lists: Lists, others: Partial<Screens> = {}, matches: MatchSummary[] = []) => valuesOfScreens({ stats, ...others }, lists, matches)

test('a match becomes the texts of its fields, and back', () => {
  const played = match({ longestLife: 3442, accuracy: 0.0859, nemesis: 'Pellworm', note: 'Twice by a tank' })
  expect(valuesOf(played)).toMatchObject({ longestLife: '57:22', accuracy: '8.59', headshots: '', note: 'Twice by a tank' })
  expect(matchFrom(valuesOf(played), LISTS).data).toEqual(played)
})

test('what is wrong in a field is told by its name', () => {
  const { errors } = matchFrom({ ...valuesOf(match()), deaths: 'four', map: '', headshots: '-1' }, LISTS)
  expect(errors).toEqual({ deaths: 'Enter a whole number, zero or more', headshots: 'Enter a whole number, zero or more', map: 'Needed' })
})

test('what follows from other values is calculated as they are typed', () => {
  const typed = { ...EMPTY, infantryKills: '27', killsInVehicle: '0', deaths: '12', shotsHit: '90', shotsFired: '486', averageLife: '5:36', killScore: '412', attackScore: '900', defenceScore: '340', supportScore: '120' }
  expect(completed(typed)).toEqual({ ...typed, kdRatio: '2.25', accuracy: '18.52', totalScore: '1772', matchTime: '1:12:48' })
  expect(completed({ ...typed, killsInVehicle: '', shotsHit: 'ten', averageLife: '', killScore: '' })).toMatchObject({ kdRatio: '', accuracy: '', totalScore: '', matchTime: '' })
})

test('a recorded ratio stays until the values it comes from change', () => {
  const recorded = valuesOf(match({ kdRatio: 3, killsInVehicle: 0, accuracy: 0.5 }))
  expect(completed({ ...recorded, role: 'Sniper' }, recorded)).toMatchObject({ kdRatio: '3', accuracy: '50' })
  expect(completed({ ...recorded, deaths: '6' }, recorded)).toMatchObject({ kdRatio: '10', accuracy: '50' })
  expect(completed({ ...recorded, shotsHit: '9' }, recorded).accuracy).toBe('')
})

test('the ratios on the screen tell when a value next to them was misread', () => {
  const values = completed({ ...EMPTY, infantryKills: '27', killsInVehicle: '0', deaths: '14', shotsHit: '90', shotsFired: '486' })
  expect(disagreements(values, { accuracy: '14.61', kdRatio: '1.93' })).toEqual([
    { fields: ['shotsHit', 'shotsFired', 'accuracy'], message: 'Accuracy is 14.61% on the screen, but 18.52% from these shots' },
  ])
  expect(disagreements(values, { kdRatio: '9.13' }).map(({ message }) => message)).toEqual(['K/D ratio is 9.13 on the screen, but 1.93 from these kills and deaths'])
  expect(disagreements(values, {})).toEqual([])
})

test('what is calculated is never to be checked by itself', () => {
  expect(valuesRead(reading({}, { accuracy: nothing, kdRatio: nothing }), LISTS).toCheck).toEqual(['headshots'])
})

test('number and level continue from the last match', () => {
  const matches = [match({ match: 8, level: null }), match({ match: 7, level: 91 }), match({ match: 6, level: 90 })] as MatchSummary[]
  expect(suggested(matches)).toEqual({ match: '9', level: '91' })
  expect(suggested([])).toEqual({ match: '1', level: '' })
})

test('a screenshot fills the fields it shows, and what it leaves out stays to be entered', () => {
  const { values, toCheck } = valuesRead(reading(), LISTS)
  expect(values).toEqual({ deaths: '4', longestLife: '57:22', result: '2-3', server: 'Iron Orchard #1', map: 'Hill 400', type: 'Warfare' })
  expect(toCheck).toEqual(['headshots'])
})

test('the side on the screen chooses the party, when it has only one', () => {
  expect(valuesRead(reading({ side: sure('Axis') }), LISTS).values.party).toBe('Germany')
  const { values, choices } = valuesRead(reading(), LISTS)
  expect([values.party, choices.party]).toEqual([undefined, ['URSS', 'USA']])
})

test('a time of day or an attacker the screen does not show is not guessed', () => {
  const { values, toCheck } = valuesRead(reading({ map: sure('FOY'), mode: sure('Offensive') }), LISTS)
  expect([values.map, values.type]).toEqual([undefined, undefined])
  expect(toCheck).toEqual(['headshots'])
})

test('a doubtful header is to be checked too', () => {
  const doubtful = { ...sure('HILL 400'), doubtful: true }
  expect(valuesRead(reading({ map: doubtful, score: nothing, server: nothing }), LISTS).toCheck).toEqual(['headshots', 'result', 'server', 'map'])
})

test('the lists say whose side a party is on, and which types a mode has', () => {
  const lists: Lists = { ...LISTS, party: [{ name: 'Italy', kind: 'Axis', hidden: false }], type: [{ name: 'Clash', kind: 'Skirmish', hidden: false }] }
  expect(valuesRead(reading({ side: sure('Axis'), mode: sure('Skirmish') }), lists).values).toMatchObject({ party: 'Italy', type: 'Clash' })
})

test('what the screen says and the lists do not have is told, and to be checked', () => {
  const read = valuesRead(reading({ map: sure('BERLIN'), mode: sure('Skirmish') }), { ...LISTS, type: [] })
  expect(read.unlisted).toEqual({ map: 'BERLIN', type: 'Skirmish' })
  expect(read.toCheck).toEqual(['headshots', 'map', 'type'])
  expect(valuesRead(reading({ map: nothing }), LISTS)).toMatchObject({ unlisted: {}, toCheck: ['headshots', 'map'] })
})

test('a hidden type is not offered', () => {
  const type = LISTS.type.map(entry => ({ ...entry, hidden: entry.name === 'Offensive US' }))
  expect(valuesRead(reading({ mode: sure('Offensive') }), { ...LISTS, type }).choices.type).toEqual(['Offensive Ger'])
})

test('scoreboard and experience fill in what the Personal Stats do not show', () => {
  const { values, toCheck, choices } = valuesRead(reading(), LISTS, { scoreboard: scoreboard(), experience: experience('ANTI-TANK') })
  expect(values).toMatchObject({ killScore: '56', attackScore: '120', defenceScore: '480', supportScore: '0', squadScore: '5783', level: '362', role: 'Anti-Tank' })
  expect(choices.role).toEqual(['Anti-Tank'])
  expect(toCheck).toEqual(['headshots'])
})

test('of several roles the first is the one played the most, and the others come next', () => {
  const { values, choices } = valuesRead(reading(), LISTS, { experience: experience('MEDIC', 'SNIPER') })
  expect([values.role, choices.role]).toEqual(['Medic', ['Medic', 'Sniper']])
})

test('a role that is not in the list is told', () => {
  const { values, unlisted, toCheck } = valuesRead(reading(), LISTS, { experience: experience('FLAMETHROWER') })
  expect([values.role, unlisted.role, toCheck]).toEqual([undefined, 'FLAMETHROWER', ['headshots', 'role']])
})

test('scores that do not add up to what the roles earned are to be checked', () => {
  const wrong = { ...experience('MEDIC'), earned: 700 }
  expect(valuesRead(reading(), LISTS, { scoreboard: scoreboard(), experience: wrong }).toCheck)
    .toEqual(['headshots', 'killScore', 'attackScore', 'defenceScore', 'supportScore'])
})

test('a server keeps the name it already has', () => {
  const servers = ['The Collective - DE', 'Pellworm Pals', 'Pellworm Pals Two - US EAST', 'Test']
  expect(knownServer('The Collective [EU|ENG] New Player Friendly', servers)).toBe('The Collective - DE')
  expect(knownServer('PELLWORM PALS TWO | 24/7', servers)).toBe('Pellworm Pals Two - US EAST')
  expect(knownServer('Greatest of them all', servers)).toBeUndefined()
})

test('a server already played on is not in doubt', () => {
  const { values, toCheck } = valuesRead(reading({ server: { ...sure('Iron Orchard #1'), doubtful: true } }), LISTS, {}, [match({ server: 'Iron Orchard - UK' })])
  expect([values.server, toCheck]).toEqual(['Iron Orchard - UK', ['headshots']])
})

test('the party is the one that side usually has on that map', () => {
  const played = [['Hill 400', 'URSS'], ['Hill 400', 'USA'], ['Hill 400', 'USA'], ['Hill 400', 'Germany'], ['Foy Day', 'URSS'], ['Foy Night', 'URSS']]
    .map(([map = '', party = '']) => match({ map, party }))
  expect(valuesRead(reading(), LISTS, {}, played).values.party).toBe('USA')
  expect(valuesRead(reading({ map: sure('FOY') }), LISTS, {}, played).values.party).toBe('URSS')
  expect(valuesRead(reading({ map: sure('KURSK') }), LISTS, {}, played).values.party).toBeUndefined()
})

test('a screen belongs to the match on the same map, the nearest in time', () => {
  const shots = [
    { id: 'first', takenAt: 0, reading: reading() },
    { id: 'second', takenAt: 100, reading: reading({ score: sure('5-0') }) },
    { id: 'third', takenAt: 60, reading: reading({ map: sure('KURSK') }) },
  ]
  const owner = (reading: ScoreboardReading | ExperienceReading, takenAt: number) => ownerOf({ id: 'x', takenAt, reading }, shots, LISTS)
  expect(owner(experience('MEDIC'), 40)).toBe('first')
  expect(owner(experience('MEDIC'), 70)).toBe('second')
  expect(owner(scoreboard(), 70)).toBe('first')
  expect(owner(scoreboard({ map: sure('UTAH BEACH') }), 40)).toBeUndefined()
  expect(owner(scoreboard({ map: nothing }), 40)).toBeUndefined()
})
