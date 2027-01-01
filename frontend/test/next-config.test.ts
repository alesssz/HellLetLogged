import { expect, test, vi } from 'vitest'

const load = async (key: string) => {
  vi.resetModules()
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', key)
  return (await import('../next.config')).default
}

test('only a publishable key is written into the pages', async () => {
  expect((await load('sb_publishable_x')).env?.SUPABASE_PUBLISHABLE_KEY).toBe('sb_publishable_x')
  await expect(load('sb_secret_x')).rejects.toThrow('must start with sb_publishable_')
})
