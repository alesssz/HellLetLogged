import type { SupabaseConfig } from './repositories/session'

export function readConfig(env: Record<string, string | undefined>): SupabaseConfig {
  const read = (name: string) => {
    const value = env[name]
    if (!value) throw new Error(`${name} is missing: see .env.example`)
    return value
  }
  const config = { url: read('SUPABASE_URL'), key: read('SUPABASE_PUBLISHABLE_KEY') }
  if (config.key.startsWith('sb_secret_')) {
    throw new Error('SUPABASE_PUBLISHABLE_KEY holds a secret key, which would bypass every permission')
  }
  return config
}
