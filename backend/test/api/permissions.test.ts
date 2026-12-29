import { beforeAll, expect, test } from 'vitest'
import { signIn } from '../local'
import { api } from './api'

const tokens = { admin: '', player: '', outsider: '' }
beforeAll(async () => {
  [tokens.admin, tokens.player, tokens.outsider] = await Promise.all([signIn('admin'), signIn('player'), signIn('outsider')])
})

test('a made-up or altered token is refused', async () => {
  expect((await api.call('GET', '/me', { token: 'made-up' })).status).toBe(401)
  const [header, , signature] = tokens.player.split('.')
  const forged = Buffer.from(JSON.stringify({ sub: '10000000-0000-4000-8000-000000000000', role: 'authenticated', exp: 9999999999 })).toString('base64url')
  expect((await api.call('GET', '/me', { token: `${header}.${forged}.${signature}` })).status).toBe(401)
})

test('whoever is not on the allowlist is refused, signed in or not', async () => {
  expect(await api.call('GET', '/me', { token: tokens.outsider })).toMatchObject({ status: 403, body: { error: { code: 'not_a_member' } } })
})

test('a member gets a profile on the first visit, and changes it', async () => {
  expect(await api.call('GET', '/me', { token: tokens.player })).toMatchObject({ status: 200, body: { email: 'player@hellletlogged.local', isAdmin: false } })
  expect(await api.call('PATCH', '/me', { token: tokens.player, body: { name: 'Vera', sharesMatches: true } })).toMatchObject({ status: 200, body: { name: 'Vera', sharesMatches: true } })
  expect(await api.call('GET', '/me', { token: tokens.player })).toMatchObject({ body: { name: 'Vera', sharesMatches: true } })
  await api.call('PATCH', '/me', { token: tokens.player, body: { name: 'New player', sharesMatches: false } })
})

test('the allowlist decides at once who enters', async () => {
  expect((await api.call('GET', '/allowlist', { token: tokens.player })).status).toBe(403)
  expect((await api.call('POST', '/allowlist', { token: tokens.admin, body: { email: 'outsider@hellletlogged.local' } })).status).toBe(201)
  expect((await api.call('GET', '/me', { token: tokens.outsider })).status).toBe(200)
  expect(await api.call('POST', '/allowlist', { token: tokens.admin, body: { email: 'outsider@hellletlogged.local' } })).toMatchObject({ status: 409 })
  expect((await api.call('DELETE', '/allowlist/outsider%40hellletlogged.local', { token: tokens.admin })).status).toBe(204)
  expect((await api.call('GET', '/me', { token: tokens.outsider })).status).toBe(403)
})
