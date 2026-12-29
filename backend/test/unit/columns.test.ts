import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { STORED_FIELDS } from '@hell-let-logged/shared'
import { expect, test } from 'vitest'
import { columnOf } from '../../src/repositories/columns'

const folder = join(import.meta.dirname, '../../../supabase/migrations')
const migrations = readdirSync(folder).sort().map(name => readFileSync(join(folder, name), 'utf8')).join('\n')

test('the matches table has a column for each field that is not calculated', () => {
  const table = /create table public\.matches \(([\s\S]*?)\n\);/.exec(migrations)?.[1] ?? ''
  const columns = [...table.matchAll(/^ {2}([a-z_]+) +(?:integer|numeric|text|date)/gm)].map(match => match[1])
  expect(columns).toEqual([...STORED_FIELDS.map(({ id }) => columnOf(id)), 'note'])
})
