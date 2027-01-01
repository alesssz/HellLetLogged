import type { Match } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { clanOf, differenceOf, isOfClan, opponentsOf, ordered, tagsSeen, type Order } from '../../src/lib/opponents'

/** The newest first, as the API sends them. */
const played = (...changes: Partial<Match>[]) => changes.map((values, index) => match({ match: index + 1, ...values })).reverse()
const named = (...names: string[]) => opponentsOf(names.map((nemesis, index) => match({ match: index + 1, nemesis, nemesisKills: 1 })))

test('a player is the same as nemesis and as victim, in capitals or not, with the latest nickname', () => {
  const [vera, pell, ...others] = opponentsOf(played(
    { nemesis: 'vera', nemesisKills: 3, victim: 'Pellworm', victimKills: 2 },
    { nemesis: 'Pellworm', nemesisKills: 1, victim: 'Vera', victimKills: 4 },
    { nemesis: 'Vera', nemesisKills: 2 },
  ))
  expect(vera).toMatchObject({ name: 'Vera', killedYou: 5, killed: 4, nemesis: [{ match: 3 }, { match: 1 }], victim: [{ match: 2 }], matches: [{ match: 3 }, { match: 2 }, { match: 1 }] })
  expect(pell).toMatchObject({ name: 'Pellworm', killedYou: 1, killed: 2 })
  expect(others).toEqual([])
})

test('nemesis and victim of the same match is one match', () => {
  expect(opponentsOf([match({ nemesis: 'Vera', nemesisKills: 3, victim: 'Vera', victimKills: 4 })])[0]?.matches).toHaveLength(1)
})

test.each([
  ['[ABC] Vera', 'ABC'], ['[abc]Vera', 'ABC'], ['ABC | Vera', 'ABC'], ['ABC_Vera', 'ABC'], ['Vera (ABC)', 'ABC'],
  ['[ABCr] Vera', 'ABC'], ['A.B.|Vera', 'A.B.'], ['[XY]=ABC=Vera', '=ABC='], ['ABC XY Vera', 'ABC XY'], ['abcd [ABC]', 'ABC'],
])('%s is of the clan %s', (name, tag) => {
  expect(isOfClan(name, tag)).toBe(true)
})

test.each([['dabcia', 'ABC'], ['ABCD Vera', 'ABC'], ['1ABC', 'ABC'], ['ABCra', 'ABC'], ['éabc', 'ABC'], ['AxB', 'A.B']])('%s is not of the clan %s', (name, tag) => {
  expect(isOfClan(name, tag)).toBe(false)
})

test('a clan adds up its players, and counts a match with two of them once', () => {
  const players = opponentsOf(played(
    { nemesis: '[ABC] Vera', nemesisKills: 3, victim: '[ABC] Pellworm', victimKills: 2 },
    { nemesis: 'Somebody', nemesisKills: 9, victim: '[ABCr] Vera', victimKills: 5 },
  ))
  const clan = clanOf('ABC', players)
  expect(clan).toMatchObject({ name: 'ABC', killedYou: 3, killed: 7 })
  expect([clan.nemesis.length, clan.victim.length, clan.matches.length]).toEqual([1, 2, 2])
  expect(clan.players.map(({ name }) => name)).toEqual(['[ABCr] Vera', '[ABC] Vera', '[ABC] Pellworm'])
})

test('the difference is between the kills a match of each side, if both are there', () => {
  const [vera] = opponentsOf(played({ nemesis: 'Vera', nemesisKills: 3 }, { nemesis: 'Vera', nemesisKills: 2 }, { victim: 'Vera', victimKills: 4 }))
  expect(vera && differenceOf(vera)).toBe(1.5)
  expect(named('Vera').map(differenceOf)).toEqual([null])
})

test('opponents are in order of kills, on either side, or of matches', () => {
  const found = opponentsOf(played(
    { nemesis: 'A', nemesisKills: 6, victim: 'B', victimKills: 9 },
    { nemesis: 'C', nemesisKills: 2, victim: 'A', victimKills: 1 },
    { nemesis: 'C', nemesisKills: 2 }, { nemesis: 'C', nemesisKills: 2 },
  ))
  const names = (order: Order) => ordered(found, order).map(({ name }) => name).join('')
  expect([names('Killed you most'), names('You killed most'), names('Met most often')]).toEqual(['CAB', 'BAC', 'CAB'])
})

test('a tag that several players share is suggested, unless it is followed', () => {
  const players = named('[XYZ] One', '[xyz]Two', 'XYZ | Three', '(XYZ) Four', '[QW] One', '[QW] Two', '[ABCr] One', '[ABCr] Two', '[ABCr] Three', '[ABCr] Four')
  expect(tagsSeen(players, ['ABC'])).toEqual([{ tag: 'XYZ', players: 4 }])
  expect(tagsSeen(players, ['=XYZ=', 'ABC'])).toEqual([])
})
