import { fromTable, type Match, type MatchTable } from '@hell-let-logged/shared'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { emptyTester, signIn } from '../local'
import { api } from './api'

let tester = ''
let player = ''
beforeAll(async () => {
  [tester, player] = await Promise.all([signIn('tester'), signIn('player')])
  await emptyTester()
  await api.call('GET', '/me', { token: tester })
})
afterAll(async () => {
  await api.call('PATCH', '/me', { token: tester, body: { sharesMatches: false } })
  await emptyTester()
})

/** Above any number the player can have in the local database. */
const NUMBER = 900_001
const numbersOf = async (token: string) => fromTable((await api.call('GET', '/matches/all', { token })).body as MatchTable).map(({ match }) => match)
const PLAYED = match({ match: NUMBER, longestLife: 3442, accuracy: 0.0859, kdRatio: 15, nemesis: 'Pellworm', note: 'Twice by a tank' })

test('a match is saved with all its values, and can be corrected', async () => {
  expect((await api.call('POST', '/matches', { token: tester, body: PLAYED })).status).toBe(201)
  expect(await api.call('GET', `/matches/${NUMBER}`, { token: tester })).toEqual({ status: 200, body: PLAYED })
  const corrected: Match = { ...PLAYED, headshots: 0, nemesis: null }
  expect((await api.call('PUT', `/matches/${NUMBER}`, { token: tester, body: corrected })).status).toBe(200)
  expect((await api.call('GET', `/matches/${NUMBER}`, { token: tester })).body).toEqual(corrected)
})

test('a number belongs to one match only', async () => {
  const other = match({ match: NUMBER + 1, date: '2026-10-02' })
  expect(await api.call('POST', '/matches', { token: tester, body: { ...other, match: NUMBER } })).toMatchObject({ status: 409, body: { error: { code: 'match_exists' } } })
  expect((await api.call('POST', '/matches', { token: tester, body: other })).status).toBe(201)
  expect(await api.call('PUT', `/matches/${NUMBER + 1}`, { token: tester, body: { ...other, match: NUMBER } })).toMatchObject({ status: 409, body: { error: { code: 'match_exists' } } })
})

test('another player\'s matches are out of reach, even when shared', async () => {
  for (const sharesMatches of [false, true]) {
    await api.call('PATCH', '/me', { token: tester, body: { sharesMatches } })
    for (const [method, body] of [['GET'], ['PUT', { ...PLAYED, deaths: 0 }], ['DELETE']] as const) {
      expect((await api.call(method, `/matches/${NUMBER}`, { token: player, body })).status).toBe(404)
    }
    expect((await api.call('GET', `/export?from=${NUMBER}`, { token: player })).status).toBe(404)
    expect(await numbersOf(player)).not.toContain(NUMBER)
  }
  expect(await numbersOf(tester)).toContain(NUMBER)
  expect((await api.call('GET', `/matches/${NUMBER}`, { token: tester })).body).toMatchObject({ deaths: 4 })
})

test('a deleted match is gone', async () => {
  expect((await api.call('DELETE', `/matches/${NUMBER}`, { token: tester })).status).toBe(204)
  expect((await api.call('GET', `/matches/${NUMBER}`, { token: tester })).status).toBe(404)
  expect((await api.call('DELETE', `/matches/${NUMBER}`, { token: tester })).status).toBe(404)
})
