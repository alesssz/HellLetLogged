import { WORKBOOK_TYPE, type MatchSummary } from '@hell-let-logged/shared'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { emptyTester, signIn } from '../local'
import { day, workbook, type Row } from '../workbook'
import { api } from './api'

let tester = ''
let player = ''
beforeAll(async () => {
  [tester, player] = await Promise.all([signIn('tester'), signIn('player')])
  await emptyTester()
  await api.call('GET', '/me', { token: tester })
})
afterAll(emptyTester)

const send = (path: string, raw: Buffer<ArrayBuffer>) => api.call('POST', path, { token: tester, raw, type: WORKBOOK_TYPE })

test('a long history is imported whole, once, and seen by its owner alone', async () => {
  const rows = Array.from({ length: 1200 }, (): Row => ({}))
  rows[1100] = { Deaths: 7, comment: 'A note' }
  const file = await workbook(rows, { beside: true })
  expect(await send('/import/preview', file)).toMatchObject({ status: 200, body: { added: 1200 } })
  expect(await api.call('GET', '/matches', { token: tester })).toEqual({ status: 200, body: [] })

  expect(await send('/import', file)).toMatchObject({ status: 200, body: { added: 1200, beside: { added: ['2 role levels', '2 clan tags', 'Starting date', 'Hours played'] } } })
  const { body: matches } = await api.call('GET', '/matches', { token: tester }) as { body: object[] }
  expect(matches).toHaveLength(1200)
  expect(matches[0]).toEqual({
    match: 1200, date: '2026-01-01', map: 'Kursk Day', type: 'Warfare', level: 90, party: 'USA', role: 'Medic', result: '3-2',
    infantryKills: 10, deaths: 5, nemesis: 'Pellworm', victim: null, server: null,
  })
  expect(JSON.stringify((await api.call('GET', '/matches', { token: player })).body)).not.toContain('Pellworm')

  rows.push({ Date: day('2026-01-02') })
  rows[0] = { Deaths: 9 }
  expect((await send('/import', await workbook(rows, { beside: true }))).body).toMatchObject({
    added: 1, alreadyHere: 1200, beside: { added: [], differences: [] },
    differences: [{ match: 1, field: 'deaths', here: 5, file: 9 }],
  })
})

test('a match already recorded leaves its number to the history, when its owner agrees', async () => {
  await emptyTester()
  const another: Row = { 'Date': day('2026-12-28'), 'Map': 'Foy Night', 'Role': 'Sniper', 'Result': '0-5', 'Infantry Kills': 30, 'Deaths': 7 }
  await send('/import', await workbook([another]))
  const history = await workbook([{}, {}])
  const numbers = async () => (await api.call('GET', '/matches', { token: tester }) as { body: MatchSummary[] }).body.map(({ match, map }) => [match, map])

  expect(await send('/import/preview', history)).toMatchObject({ body: { added: 2, clashes: [{ here: { match: 1 }, moveTo: 3 }] } })
  expect(await send('/import', history)).toMatchObject({ body: { added: 1 } })
  expect(await numbers()).toEqual([[2, 'Kursk Day'], [1, 'Foy Night']])
  expect(await send('/import?moveClashes=true', history)).toMatchObject({ status: 200, body: { added: 1 } })
  expect(await numbers()).toEqual([[3, 'Foy Night'], [2, 'Kursk Day'], [1, 'Kursk Day']])
})
