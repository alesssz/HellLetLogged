import { afterAll, beforeAll, expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { emptyTester, signIn } from '../local'
import { api } from './api'

const PLAYED = match({ match: 1, date: '2026-10-02', result: '5-0', infantryKills: 12, deaths: 4, note: 'for my eyes only' })
const PATHS = ['', '/matches', '/matches/all', '/matches/1', '/progress', '/clans']

let tester = ''
let player = ''
let id = ''
const share = (sharesMatches: boolean) => api.call('PATCH', '/me', { token: tester, body: { sharesMatches } })
const read = async (path: string) => api.call('GET', `/players${path}`, { token: player })
const found = async () => (await read('')).body as { id: string }[]

beforeAll(async () => {
  [tester, player] = await Promise.all([signIn('tester'), signIn('player')])
  await emptyTester()
  const [me] = await Promise.all([share(false), api.call('GET', '/me', { token: player })])
  id = (me.body as { id: string }).id
  for (const [method, path, body] of [
    ['POST', '/matches', PLAYED], ['POST', '/clans', { tag: 'ZZTOP' }],
    ['PUT', '/progress', { startedOn: null, hoursPlayed: 1180.5, hoursOn: null, roleLevels: [] }],
  ] as const) expect((await api.call(method, path, { token: tester, body })).status).toBeLessThan(300)
})
afterAll(async () => {
  await share(false)
  await emptyTester()
})

test('a member is read by the others while they share, and everything hides at once when they stop', async () => {
  for (const shared of [false, true, false]) {
    await share(shared)
    expect((await found()).some(player => player.id === id)).toBe(shared)
    for (const path of PATHS) expect((await read(`/${id}${path}`)).status).toBe(shared ? 200 : 404)
  }
})

test('the matches are added up, and come whole apart from the note', async () => {
  await share(true)
  expect((await found()).find(player => player.id === id)).toMatchObject({ matches: 1, won: 1, kills: 12, deaths: 4, lastPlayed: '2026-10-02' })
  expect(await read(`/${id}/matches/1`)).toEqual({ status: 200, body: { ...PLAYED, note: null } })
  expect(JSON.stringify((await read(`/${id}/matches/all`)).body)).not.toContain('for my eyes only')
  expect(await read(`/${id}/clans`)).toEqual({ status: 200, body: ['ZZTOP'] })
  expect(await read(`/${id}/progress`)).toMatchObject({ body: { hoursPlayed: 1180.5 } })
})

test('the owner still reads their notes', async () => {
  expect(await api.call('GET', '/matches/1', { token: tester })).toEqual({ status: 200, body: PLAYED })
  expect(JSON.stringify((await api.call('GET', '/matches/all', { token: tester })).body)).toContain('for my eyes only')
})
