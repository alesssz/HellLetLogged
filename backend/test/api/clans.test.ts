import { afterAll, beforeAll, expect, test } from 'vitest'
import { emptyTester, signIn } from '../local'
import { api } from './api'

let tester = ''
let player = ''
const share = (sharesMatches: boolean) => api.call('PATCH', '/me', { token: tester, body: { sharesMatches } })
beforeAll(async () => {
  [tester, player] = await Promise.all([signIn('tester'), signIn('player')])
  await emptyTester()
  await Promise.all([share(false), api.call('GET', '/me', { token: player })])
})
afterAll(async () => {
  await share(false)
  await emptyTester()
})

test('a clan is followed until it is removed, and only once', async () => {
  for (const tag of ['ZZTOP', '=Zz/9=']) expect((await api.call('POST', '/clans', { token: tester, body: { tag } })).status).toBe(201)
  expect((await api.call('POST', '/clans', { token: tester, body: { tag: 'zztop' } })).status).toBe(409)
  expect((await api.call('GET', '/clans', { token: tester })).body).toEqual(['=Zz/9=', 'ZZTOP'])
  expect((await api.call('DELETE', `/clans/${encodeURIComponent('=Zz/9=')}`, { token: tester })).status).toBe(204)
  expect((await api.call('GET', '/clans', { token: tester })).body).toEqual(['ZZTOP'])
})

test('the clans of another player are neither listed nor removed, shared or not', async () => {
  for (const shared of [false, true]) {
    await share(shared)
    expect((await api.call('GET', '/clans', { token: player })).body).not.toContain('ZZTOP')
    expect((await api.call('DELETE', '/clans/ZZTOP', { token: player })).status).toBe(404)
  }
  expect((await api.call('GET', '/clans', { token: tester })).body).toEqual(['ZZTOP'])
})
