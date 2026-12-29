import { WORKBOOK_TYPE } from '@hell-let-logged/shared'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { match } from '../../../shared/test/match'
import { emptyTester, removeAtlantis, signIn } from '../local'
import { workbook } from '../workbook'
import { api } from './api'

let admin = ''
let tester = ''
const clean = async () => {
  await emptyTester()
  await removeAtlantis()
}
beforeAll(async () => {
  [admin, tester] = await Promise.all([signIn('admin'), signIn('tester')])
  await clean()
  await api.call('GET', '/me', { token: tester })
})
afterAll(clean)

const PLAYED = match({ match: 900_001, map: 'Atlantis Day' })

test('only the administrator adds a map, and every member can use it', async () => {
  const entry = { name: 'Atlantis Day', kind: 'ruins' }
  expect((await api.call('POST', '/lists/map', { token: tester, body: entry })).status).toBe(403)
  expect((await api.call('POST', '/matches', { token: tester, body: PLAYED })).status).toBe(400)
  expect((await api.call('POST', '/lists/map', { token: admin, body: entry })).status).toBe(201)
  expect((await api.call('GET', '/lists', { token: tester })).body).toMatchObject({ map: expect.arrayContaining([{ ...entry, hidden: false }]) as unknown })
  expect((await api.call('POST', '/matches', { token: tester, body: PLAYED })).status).toBe(201)
})

test('a new name reaches the matches of every player, and the next import', async () => {
  expect((await api.call('PATCH', '/lists/map/Atlantis%20Day', { token: admin, body: { name: 'Atlantis Night', hidden: true } })).status).toBe(200)
  expect((await api.call('GET', '/matches/900001', { token: tester })).body).toEqual({ ...PLAYED, map: 'Atlantis Night' })
  const raw = await workbook([{ Match: 1, Map: 'Atlantis Day' }, { Match: 2, Map: 'atlantis night' }])
  expect((await api.call('POST', '/import/preview', { token: tester, raw, type: WORKBOOK_TYPE })).body).toMatchObject({
    added: 1, unlisted: [{ list: 'map', name: 'Atlantis Day', matches: 1 }],
  })
})

test('a map is deleted only once no match has it', async () => {
  const remove = () => api.call('DELETE', '/lists/map/Atlantis%20Night', { token: admin })
  expect(await remove()).toMatchObject({ status: 409, body: { error: { code: 'in_use' } } })
  await emptyTester()
  expect((await remove()).status).toBe(204)
  expect((await remove()).status).toBe(404)
})
