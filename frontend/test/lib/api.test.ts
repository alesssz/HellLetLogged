import { WORKBOOK_TYPE } from '@hell-let-logged/shared'
import { expect, test, vi } from 'vitest'
import { createApiClient } from '../../src/lib/api'

const answer = (status: number, body?: unknown) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status }))

test('requests carry the token of the session', async () => {
  const fetcher = answer(200, { name: 'Vera' })
  const api = createApiClient(() => Promise.resolve('token'), fetcher)
  expect(await api('PATCH', '/me', { name: 'Vera' })).toEqual({ name: 'Vera' })
  const [path, request] = fetcher.mock.calls[0] ?? []
  expect(path).toBe('/api/me')
  expect(request).toMatchObject({ method: 'PATCH', headers: { 'Authorization': 'Bearer token', 'Content-Type': 'application/json' } })
  expect(await (request?.body as Blob).text()).toBe('{"name":"Vera"}')
})

test('a file is sent as it is', async () => {
  const fetcher = answer(200, {})
  const file = new Blob(['x'], { type: 'application/x-test' })
  await createApiClient(() => Promise.resolve('token'), fetcher)('POST', '/import', file)
  expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ body: file, headers: { 'Content-Type': 'application/x-test' } })
})

test('an empty answer is accepted', async () => {
  expect(await createApiClient(() => Promise.resolve('token'), answer(204))('DELETE', '/x')).toBeUndefined()
})

test('an error keeps its code and message', async () => {
  const api = createApiClient(() => Promise.resolve(null), answer(403, { error: { code: 'not_a_member', message: 'No' } }))
  await expect(api('GET', '/me')).rejects.toMatchObject({ code: 'not_a_member', message: 'No' })
})

test('an answer that is not from the API, or none at all, becomes a clear error', async () => {
  const token = () => Promise.resolve('token')
  const page = vi.fn<typeof fetch>().mockResolvedValue(new Response('<html>', { status: 502 }))
  await expect(createApiClient(token, page)('GET', '/me')).rejects.toMatchObject({ code: 'unexpected' })
  const offline = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'))
  await expect(createApiClient(token, offline)('GET', '/me')).rejects.toMatchObject({ code: 'unexpected' })
})

test('a workbook in the answer comes as a file', async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('rows', { headers: { 'Content-Type': WORKBOOK_TYPE } }))
  const file = await createApiClient(() => Promise.resolve('token'), fetcher)<Blob>('GET', '/export')
  expect(await file.text()).toBe('rows')
})
