import { afterAll, beforeAll, expect, test } from 'vitest'
import { emptyTester, signIn } from '../local'
import { api } from './api'

const NOTHING = { startedOn: null, hoursPlayed: null, hoursOn: null, roleLevels: [] }
const KEPT = {
  startedOn: '2020-04-19', hoursPlayed: 1180.5, hoursOn: '2026-10-06',
  roleLevels: [{ role: 'Medic', level: 6, reachedOn: null }, { role: 'Sniper', level: 10, reachedOn: '2023-06-23' }],
}

let tester = ''
let player = ''
const share = (sharesMatches: boolean) => api.call('PATCH', '/me', { token: tester, body: { sharesMatches } })
beforeAll(async () => {
  [tester, player] = await Promise.all([signIn('tester'), signIn('player')])
  await emptyTester()
  await share(false)
})
afterAll(async () => {
  await share(false)
  await emptyTester()
})

test('hours and levels are empty until they are saved, and then replaced', async () => {
  expect(await api.call('GET', '/progress', { token: tester })).toEqual({ status: 200, body: NOTHING })
  for (const body of [{ ...KEPT, roleLevels: [{ role: 'Officer', level: 1, reachedOn: null }] }, KEPT]) {
    expect(await api.call('PUT', '/progress', { token: tester, body })).toEqual({ status: 200, body })
  }
  const { body } = await api.call('GET', '/progress', { token: tester }) as { body: typeof KEPT }
  expect({ ...body, roleLevels: body.roleLevels.toSorted((a, b) => a.role.localeCompare(b.role)) }).toEqual(KEPT)
})

test('those of another player are not read, shared or not', async () => {
  for (const shared of [false, true]) {
    await share(shared)
    expect(JSON.stringify((await api.call('GET', '/progress', { token: player })).body)).not.toContain('1180.5')
  }
})
