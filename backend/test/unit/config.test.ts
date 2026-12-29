import { expect, test } from 'vitest'
import { readConfig } from '../../src/config'

test('the configuration comes from the environment', () => {
  expect(readConfig({ SUPABASE_URL: 'http://127.0.0.1:1', SUPABASE_PUBLISHABLE_KEY: 'key' })).toEqual({ url: 'http://127.0.0.1:1', key: 'key' })
})

test('a missing variable is named', () => {
  expect(() => readConfig({ SUPABASE_URL: 'http://127.0.0.1:1' })).toThrow('SUPABASE_PUBLISHABLE_KEY')
})

test('a secret key is refused, as it would bypass every permission', () => {
  expect(() => readConfig({ SUPABASE_URL: 'http://127.0.0.1:1', SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' })).toThrow('secret')
})
