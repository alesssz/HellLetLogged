import type { SupabaseConfig } from './repositories/session'

/** The key ends up in the pages, where anyone can read it: a secret one would bypass every permission. */
export function publishable(key: string): string {
  if (!key.startsWith('sb_publishable_')) throw new Error('SUPABASE_PUBLISHABLE_KEY must start with sb_publishable_')
  return key
}

export function readConfig(env: Record<string, string | undefined>): SupabaseConfig {
  const read = (name: string) => {
    const value = env[name]
    if (!value) throw new Error(`${name} is missing: see .env.example`)
    return value
  }
  return { url: read('SUPABASE_URL'), key: publishable(read('SUPABASE_PUBLISHABLE_KEY')) }
}
