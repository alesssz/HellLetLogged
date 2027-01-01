import { expect, test } from 'vitest'
import { readConfig } from '../../src/config'

const URL = 'http://127.0.0.1:1'

test('the configuration comes from the environment', () => {
  expect(readConfig({ SUPABASE_URL: URL, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' })).toEqual({ url: URL, key: 'sb_publishable_x' })
})

test('a missing variable is named', () => {
  expect(() => readConfig({ SUPABASE_URL: URL })).toThrow('SUPABASE_PUBLISHABLE_KEY')
})

// The older keys are refused too: the secret one and the public one look the same.
test.each(['sb_secret_x', 'eyJhbGciOiJIUzI1NiJ9.x.x'])('a key that is not publishable is refused, and never printed: %s', (key) => {
  const read = () => readConfig({ SUPABASE_URL: URL, SUPABASE_PUBLISHABLE_KEY: key })
  expect(read).toThrow('must start with sb_publishable_')
  expect(read).not.toThrow(key)
})
