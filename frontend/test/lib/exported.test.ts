import { expect, test, vi } from 'vitest'
import { lastExported, markExported } from '../../src/lib/exported'

test('the last match exported is kept for each user, and an older export does not bring it back', () => {
  const stored = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value) })
  expect(lastExported('anna')).toBe(0)
  markExported('anna', 12)
  markExported('anna', 7)
  expect([lastExported('anna'), lastExported('ben')]).toEqual([12, 0])
})
