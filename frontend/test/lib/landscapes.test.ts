import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { KINDS } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { LISTS } from '../../../shared/test/lists'
import { landscapeOf } from '../../src/lib/landscapes'

test.each(KINDS.map)('there is a landscape for %s, at each time of day', (kind) => {
  for (const time of ['Day', 'Night', 'Dusk', 'Dawn']) {
    const map = `Berlin ${time}`
    expect(existsSync(join(import.meta.dirname, '../../public', landscapeOf(map, [{ name: map, kind, hidden: false }]).src))).toBe(true)
  }
})

test('two places of a terrain are told apart, at any time of day', () => {
  const mirrored = (map: string) => landscapeOf(map, [...LISTS.map, { name: 'Kharkov Day', kind: 'steppe', hidden: false }]).mirrored
  expect([mirrored('Kursk Day'), mirrored('Kursk Night')]).toEqual([false, false])
  expect(mirrored('Kharkov Day')).toBe(true)
})

test('a map still to be chosen has a landscape', () => {
  expect(landscapeOf('', LISTS.map)).toEqual({ src: '/landscapes/steppe-day.svg', mirrored: false })
})
