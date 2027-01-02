import { afterAll, beforeEach, expect, test, vi } from 'vitest'
import { createApp } from '../../src/app'
import type { Session } from '../../src/repositories/session'
import { REQUESTS_A_MINUTE } from '../../src/routes'
import { start } from '../start'
import { workbook } from '../workbook'
import { fromTable, WORKBOOK_TYPE, type Lists, type Match, type MatchTable, type Progress } from '@hell-let-logged/shared'
import type { History } from '../../src/history'
import { LISTS } from '../../../shared/test/lists'
import { match } from '../../../shared/test/match'

const users = {
  member: { id: 'm', email: 'member@example.test', isMember: true, isAdmin: false },
  admin: { id: 'a', email: 'admin@example.test', isMember: true, isAdmin: true },
  outsider: { id: 'o', email: 'outsider@example.test', isMember: false, isAdmin: false },
}

/** Another member, who shares one match. */
const SHARING = { id: '20000000-0000-4000-8000-000000000000', name: 'Tomas' }
const SHARED_MATCH = match({ match: 7 })
const PRIVATE = '30000000-0000-4000-8000-000000000000'

const NO_PROGRESS: Progress = { startedOn: null, hoursPlayed: null, hoursOn: null, roleLevels: [] }

let emails: string[]
let added: History[]
let saved: Match[]
let lists: Lists
let tags: string[]
let progress: Progress
let broken = false

const matchesOf = (owner: string) => owner === SHARING.id ? [SHARED_MATCH] : saved

function connect(token: string): Session {
  return {
    access: () => broken ? Promise.reject(new Error('secret detail')) : Promise.resolve(users[token as keyof typeof users] ?? null),
    profiles: {
      find: id => Promise.resolve(id === PRIVATE ? null : { id, name: id === SHARING.id ? SHARING.name : 'Vera', isAdmin: false, sharesMatches: false }),
      sharing: () => Promise.resolve([{ ...SHARING, matches: 1, won: 1, kills: 60, deaths: 20, lastPlayed: '2026-10-01' }]),
      create: () => Promise.resolve(),
      update: (id, changes) => Promise.resolve({ id, name: 'Vera', isAdmin: false, sharesMatches: false, ...changes }),
    },
    allowlist: {
      list: () => Promise.resolve(emails.map(email => ({ email, createdAt: '2026-01-01T00:00:00Z' }))),
      add: (email) => {
        if (emails.includes(email)) return Promise.resolve(false)
        emails.push(email)
        return Promise.resolve(true)
      },
      remove: (email) => {
        const found = emails.includes(email)
        emails = emails.filter(other => other !== email)
        return Promise.resolve(found)
      },
    },
    lists: {
      read: () => Promise.resolve(lists),
      add: (list, { name, kind }) => {
        lists = { ...lists, [list]: [...lists[list], { name, kind, hidden: false }] }
        return Promise.resolve()
      },
      change: (list, name, changes) => {
        lists = { ...lists, [list]: lists[list].map(entry => entry.name === name ? { ...entry, ...changes } : entry) }
        return Promise.resolve()
      },
      remove: (list, name) => {
        const used = saved.some(match => match[list] === name)
        if (!used) lists = { ...lists, [list]: lists[list].filter(entry => entry.name !== name) }
        return Promise.resolve(!used)
      },
    },
    matches: {
      summaries: owner => Promise.resolve(matchesOf(owner)),
      onDay: (_user, date) => Promise.resolve(saved.filter(match => match.date === date)),
      full: (owner, from = 0) => Promise.resolve(matchesOf(owner).filter(({ match }) => match >= from)),
      find: (owner, number) => Promise.resolve(matchesOf(owner).find(({ match }) => match === number) ?? null),
      add: (match) => {
        saved.push(match)
        return Promise.resolve(true)
      },
      replace: (_user, number, match) => {
        saved = saved.map(other => other.match === number ? match : other)
        return Promise.resolve(true)
      },
      remove: (_user, number) => {
        const count = saved.length
        saved = saved.filter(({ match }) => match !== number)
        return Promise.resolve(saved.length < count)
      },
    },
    clans: {
      tags: owner => Promise.resolve(owner === SHARING.id ? ['XYZ'] : tags),
      add: (tag) => {
        tags = [...tags, tag]
        return Promise.resolve()
      },
      remove: (_user, tag) => {
        const count = tags.length
        tags = tags.filter(other => other !== tag)
        return Promise.resolve(tags.length < count)
      },
    },
    progress: {
      read: owner => Promise.resolve(owner === SHARING.id ? { ...NO_PROGRESS, hoursPlayed: 7 } : progress),
      save: (changed) => {
        progress = changed
        return Promise.resolve()
      },
    },
    history: {
      read: () => Promise.resolve({ ...NO_PROGRESS, matches: [], clanTags: [] }),
      add: (history) => {
        added.push(history)
        return Promise.resolve()
      },
    },
  }
}

const api = await start(createApp(connect))
afterAll(() => api.close())
beforeEach(() => {
  emails = ['admin@example.test', 'member@example.test']
  added = []
  lists = LISTS
  tags = ['ABC']
  progress = NO_PROGRESS
  saved = [match({ match: 1 }), match({ match: 2, infantryKills: 5 })]
  broken = false
})

const PROTECTED = [
  ['GET', '/me'], ['PATCH', '/me'], ['GET', '/matches'], ['POST', '/matches'],
  ['GET', '/matches/all'], ['GET', '/matches/1'], ['PUT', '/matches/1'], ['DELETE', '/matches/1'],
  ['POST', '/import/preview'], ['POST', '/import'], ['GET', '/export'], ['GET', '/lists'],
  ['GET', '/progress'], ['PUT', '/progress'],
  ['GET', '/clans'], ['POST', '/clans'], ['DELETE', '/clans/ABC'],
  ['GET', '/players'],
  ...['', '/matches', '/matches/all', '/matches/7', '/progress', '/clans'].map(path => ['GET', `/players/${SHARING.id}${path}`] as const),
  ['POST', '/lists/map'], ['PATCH', '/lists/map/Foy%20Day'], ['DELETE', '/lists/map/Foy%20Day'],
  ['GET', '/allowlist'], ['POST', '/allowlist'], ['DELETE', '/allowlist/x@example.test'],
] as const

test('health answers without signing in', async () => {
  expect(await api.call('GET', '/health')).toEqual({ status: 200, body: { status: 'ok' } })
})

test('too many requests from one address are refused, and those from another are not', async () => {
  const limited = await start(createApp(connect))
  const from = (address: string) => limited.call('GET', '/health', { headers: { 'x-forwarded-for': address } })
  for (let sent = 0; sent < REQUESTS_A_MINUTE; sent += 100) await Promise.all(Array.from({ length: 100 }, () => from('203.0.113.1')))
  expect(await from('203.0.113.1')).toMatchObject({ status: 429, body: { error: { code: 'too_many_requests' } } })
  expect((await from('203.0.113.2')).status).toBe(200)
  await limited.close()
})

test.each(PROTECTED)('%s %s refuses who is signed out', async (method, path) => {
  expect(await api.call(method, path)).toMatchObject({ status: 401, body: { error: { code: 'signed_out' } } })
  expect((await api.call(method, path, { token: 'expired' })).status).toBe(401)
})

test.each(PROTECTED)('%s %s refuses who is not on the allowlist', async (method, path) => {
  expect(await api.call(method, path, { token: 'outsider' })).toMatchObject({ status: 403, body: { error: { code: 'not_a_member' } } })
})

test.each(PROTECTED.slice(-6))('%s %s refuses who is not an administrator', async (method, path) => {
  expect(await api.call(method, path, { token: 'member' })).toMatchObject({ status: 403, body: { error: { code: 'not_an_administrator' } } })
})

test('a member reads and changes their profile', async () => {
  expect(await api.call('GET', '/me', { token: 'member' })).toEqual({
    status: 200, body: { id: 'm', name: 'Vera', isAdmin: false, sharesMatches: false, email: 'member@example.test' },
  })
  expect(await api.call('PATCH', '/me', { token: 'member', body: { sharesMatches: true } })).toMatchObject({ status: 200, body: { sharesMatches: true } })
})

test('a change that is not allowed is refused before reaching the database', async () => {
  expect(await api.call('PATCH', '/me', { token: 'member', body: { isAdmin: true } })).toMatchObject({ status: 400, body: { error: { code: 'invalid' } } })
  expect((await api.call('PATCH', '/me', { token: 'member', raw: '{' })).status).toBe(400)
  expect((await api.call('PATCH', '/me', { token: 'member' })).status).toBe(400)
})

test('a match is added, read, changed and deleted', async () => {
  const token = 'member'
  const played = match({ match: 3, date: '2026-10-02' })
  expect(await api.call('POST', '/matches', { token, body: played })).toEqual({ status: 201, body: played })
  expect(await api.call('GET', '/matches/3', { token })).toEqual({ status: 200, body: played })
  expect(await api.call('PUT', '/matches/3', { token, body: { ...played, headshots: 11 } })).toMatchObject({ status: 200, body: { headshots: 11 } })
  expect((await api.call('DELETE', '/matches/3', { token })).status).toBe(204)
  expect(saved.map(({ match }) => match)).toEqual([1, 2])
})

test('every match is read with all its values', async () => {
  const { status, body } = await api.call('GET', '/matches/all', { token: 'member' })
  expect(status).toBe(200)
  expect(fromTable(body as MatchTable)).toEqual(saved)
})

test('a match that is not there cannot be read, changed or deleted', async () => {
  for (const [method, path, body] of [['GET', '/matches/9'], ['PUT', '/matches/9', match({ match: 9 })], ['DELETE', '/matches/9'], ['GET', '/export?from=9']] as const) {
    expect(await api.call(method, path, { token: 'member', body })).toMatchObject({ status: 404, body: { error: { code: 'not_found' } } })
  }
  expect((await api.call('GET', '/matches/x', { token: 'member' })).status).toBe(400)
})

test('a match with errors is refused, confirmed or not', async () => {
  for (const changes of [{ deaths: -1 }, { map: 'Atlantis' }, { result: '0--5' }, { won: 1 }]) {
    const request = { token: 'member', body: { ...match({ match: 3 }), ...changes } }
    expect(await api.call('POST', '/matches?confirmed=true', request)).toMatchObject({ status: 400, body: { error: { code: 'invalid' } } })
    expect((await api.call('PUT', '/matches/1?confirmed=true', request)).status).toBe(400)
  }
  expect(saved).toHaveLength(2)
})

test('a match with warnings is saved only once confirmed', async () => {
  const request = { token: 'member', body: match({ match: 3, headshots: 61 }) }
  const { status, body } = await api.call('POST', '/matches', request)
  expect({ status, body }).toEqual({ status: 409, body: { error: {
    code: 'unconfirmed', message: 'More headshots than infantry kills. It looks like match 1, already recorded',
  } } })
  expect(saved).toHaveLength(2)
  expect((await api.call('POST', '/matches?confirmed=true', request)).status).toBe(201)
})

test('a changed match is not a duplicate of itself', async () => {
  expect((await api.call('PUT', '/matches/1', { token: 'member', body: match({ match: 1, role: 'Officer' }) })).status).toBe(200)
  expect((await api.call('PUT', '/matches/2', { token: 'member', body: match({ match: 2 }) })).status).toBe(409)
})

test('a preview saves nothing, and an import what the preview said', async () => {
  const request = { token: 'member', raw: await workbook([{}, { Deaths: null }]), type: WORKBOOK_TYPE }
  const report = { added: 1, refused: [{ where: 'Match 2' }] }
  expect(await api.call('POST', '/import/preview', request)).toMatchObject({ status: 200, body: report })
  expect(added).toEqual([])
  expect(await api.call('POST', '/import', request)).toMatchObject({ status: 200, body: report })
  expect(added).toMatchObject([{ matches: [{ match: 1 }] }])
})

test('an import that is not a workbook is refused, and saves nothing', async () => {
  for (const request of [{ raw: 'x', type: WORKBOOK_TYPE }, { body: {} }, {}]) {
    expect(await api.call('POST', '/import', { token: 'member', ...request })).toMatchObject({ status: 400, body: { error: { code: 'invalid' } } })
  }
  expect((await api.call('POST', '/import?keepDates=x', { token: 'member', raw: await workbook([{}]), type: WORKBOOK_TYPE })).status).toBe(400)
  expect(added).toEqual([])
})

test('a player follows a clan, and stops', async () => {
  const token = 'member'
  expect(await api.call('POST', '/clans', { token, body: { tag: ' =X/Y= ' } })).toEqual({ status: 201, body: { tag: '=X/Y=' } })
  expect(await api.call('GET', '/clans', { token })).toEqual({ status: 200, body: ['=X/Y=', 'ABC'] })
  expect((await api.call('DELETE', `/clans/${encodeURIComponent('=X/Y=')}`, { token })).status).toBe(204)
  expect(await api.call('DELETE', '/clans/abc', { token })).toMatchObject({ status: 404, body: { error: { code: 'not_found' } } })
  expect(tags).toEqual(['ABC'])
})

test('a clan already followed is refused, however it is written, and so is a tag without letters or numbers', async () => {
  expect(await api.call('POST', '/clans', { token: 'member', body: { tag: 'abc' } })).toMatchObject({ status: 409, body: { error: { code: 'already_listed' } } })
  for (const tag of ['', '[]', 'x'.repeat(31), 7]) expect((await api.call('POST', '/clans', { token: 'member', body: { tag } })).status).toBe(400)
  expect(tags).toEqual(['ABC'])
})

test('a player keeps their hours and levels', async () => {
  const token = 'member'
  const body = { startedOn: '2020-04-19', hoursPlayed: 1180.5, hoursOn: '2026-10-06', roleLevels: [{ role: 'Medic', level: 6, reachedOn: null }] }
  expect(await api.call('GET', '/progress', { token })).toEqual({ status: 200, body: NO_PROGRESS })
  expect(await api.call('PUT', '/progress', { token, body })).toEqual({ status: 200, body })
  expect(await api.call('PUT', '/progress', { token, body: { ...body, roleLevels: [{ role: 'Wizard', level: 6, reachedOn: null }] } })).toMatchObject({ status: 400, body: { error: { code: 'invalid' } } })
  expect(await api.call('GET', '/progress', { token })).toEqual({ status: 200, body })
})

test('the matches of who shares are read, and what is beside them', async () => {
  const read = (path: string) => api.call('GET', `/players${path}`, { token: 'member' })
  expect(await read('')).toEqual({ status: 200, body: [{ ...SHARING, matches: 1, won: 1, kills: 60, deaths: 20, lastPlayed: '2026-10-01' }] })
  expect(await read(`/${SHARING.id}`)).toEqual({ status: 200, body: SHARING })
  expect(await read(`/${SHARING.id}/matches`)).toEqual({ status: 200, body: [SHARED_MATCH] })
  expect(fromTable((await read(`/${SHARING.id}/matches/all`)).body as MatchTable)).toEqual([SHARED_MATCH])
  expect(await read(`/${SHARING.id}/matches/7`)).toEqual({ status: 200, body: SHARED_MATCH })
  expect((await read(`/${SHARING.id}/matches/1`)).status).toBe(404)
  expect(await read(`/${SHARING.id}/progress`)).toMatchObject({ status: 200, body: { hoursPlayed: 7 } })
  expect(await read(`/${SHARING.id}/clans`)).toEqual({ status: 200, body: ['XYZ'] })
})

test('who does not share is not found, like who does not exist', async () => {
  for (const id of [PRIVATE, 'x']) {
    for (const path of ['', '/matches', '/matches/all', '/matches/7', '/progress', '/clans']) {
      expect(await api.call('GET', `/players/${id}${path}`, { token: 'member' })).toMatchObject({ status: 404, body: { error: { code: 'not_shared' } } })
    }
  }
})

test('nothing of another player can be changed, and their matches are not exported', async () => {
  const changes = [
    ['POST', '/matches', match({ match: 8 })], ['PUT', '/matches/7', match({ match: 7 })], ['DELETE', '/matches/7'],
    ['PUT', '/progress', NO_PROGRESS], ['POST', '/clans', { tag: 'NEW' }], ['DELETE', '/clans/XYZ'], ['GET', '/export'],
  ] as const
  for (const [method, path, body] of changes) expect((await api.call(method, `/players/${SHARING.id}${path}`, { token: 'member', body })).status).toBe(404)
  expect(saved).toHaveLength(2)
  expect(tags).toEqual(['ABC'])
})

test('the administrator manages the allowlist', async () => {
  expect((await api.call('POST', '/allowlist', { token: 'admin', body: { email: 'New@Example.test' } })).status).toBe(201)
  expect(emails).toContain('new@example.test')
  expect(await api.call('POST', '/allowlist', { token: 'admin', body: { email: 'new@example.test' } })).toMatchObject({ status: 409, body: { error: { code: 'already_allowed' } } })
  expect((await api.call('DELETE', '/allowlist/new%40example.test', { token: 'admin' })).status).toBe(204)
  expect((await api.call('DELETE', '/allowlist/new%40example.test', { token: 'admin' })).status).toBe(404)
})

test('the administrator cannot lock themselves out', async () => {
  expect(await api.call('DELETE', '/allowlist/ADMIN%40example.test', { token: 'admin' })).toMatchObject({ status: 409, body: { error: { code: 'own_email' } } })
  expect(emails).toContain('admin@example.test')
})

test('a new entry of a list is at once good for a match', async () => {
  const request = { token: 'member', body: match({ match: 3, date: '2026-10-02', map: 'Berlin Day' }) }
  expect((await api.call('POST', '/matches', request)).status).toBe(400)
  expect(await api.call('POST', '/lists/map', { token: 'admin', body: { name: ' Berlin Day', kind: 'ruins' } })).toEqual({ status: 201, body: { name: 'Berlin Day', kind: 'ruins', hidden: false } })
  expect((await api.call('POST', '/matches', request)).status).toBe(201)
})

test('the lists are read by every member, in alphabetical order', async () => {
  await api.call('POST', '/lists/party', { token: 'admin', body: { name: 'Italy', kind: 'Axis' } })
  const { status, body } = await api.call('GET', '/lists', { token: 'member' })
  expect(status).toBe(200)
  expect((body as Lists).party.map(({ name }) => name)).toEqual(['Germany', 'Italy', 'URSS', 'USA'])
})

test('a name already in a list is refused, however it is written', async () => {
  const refused = { status: 409, body: { error: { code: 'already_listed' } } }
  expect(await api.call('POST', '/lists/role', { token: 'admin', body: { name: 'anti tank', kind: 'Infantry' } })).toMatchObject(refused)
  expect(await api.call('PATCH', '/lists/role/Medic', { token: 'admin', body: { name: 'SNIPER' } })).toMatchObject(refused)
  expect(lists).toEqual(LISTS)
})

test('an entry is renamed, hidden and deleted', async () => {
  const token = 'admin'
  expect(await api.call('PATCH', '/lists/role/Anti-Tank', { token, body: { name: 'Anti Tank' } })).toEqual({ status: 200, body: { name: 'Anti Tank', kind: 'Infantry', hidden: false } })
  expect(await api.call('PATCH', '/lists/role/Anti%20Tank', { token, body: { hidden: true } })).toMatchObject({ status: 200, body: { hidden: true } })
  expect((await api.call('DELETE', '/lists/role/Anti%20Tank', { token })).status).toBe(204)
  expect(lists.role.map(({ name }) => name)).not.toContain('Anti Tank')
})

test('an entry that a match has cannot be deleted', async () => {
  const { role } = match({})
  expect(await api.call('DELETE', `/lists/role/${role}`, { token: 'admin' })).toMatchObject({ status: 409, body: { error: { code: 'in_use' } } })
  expect(lists).toEqual(LISTS)
})

test('what is not in the lists cannot be changed, nor a list that does not exist', async () => {
  const token = 'admin'
  expect((await api.call('PATCH', '/lists/map/Atlantis', { token, body: { hidden: true } })).status).toBe(404)
  expect((await api.call('DELETE', '/lists/map/Atlantis', { token })).status).toBe(404)
  expect((await api.call('POST', '/lists/server', { token, body: { name: 'X', kind: 'ruins' } })).status).toBe(400)
  expect((await api.call('POST', '/lists/map', { token, body: { name: 'Berlin Day', kind: 'Axis' } })).status).toBe(400)
  expect((await api.call('PATCH', '/lists/map/Foy%20Day', { token, body: {} })).status).toBe(400)
})

test('an unknown address is not found', async () => {
  expect(await api.call('GET', '/nothing', { token: 'member' })).toMatchObject({ status: 404, body: { error: { code: 'not_found' } } })
})

test('an unexpected error is logged, and says nothing of its cause', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  broken = true
  const { status, body } = await api.call('GET', '/me', { token: 'member' })
  expect(status).toBe(500)
  expect(JSON.stringify(body)).not.toContain('secret detail')
  expect(log).toHaveBeenCalledOnce()
  log.mockRestore()
})
