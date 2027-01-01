import { readConfig } from '../src/config'

process.loadEnvFile(`${import.meta.dirname}/../../.env`)
export const config = readConfig(process.env)
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(config.url)) throw new Error('These tests write data: they only run on the local stack')

export async function signIn(name: string): Promise<string> {
  const response = await fetch(`${config.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'apikey': config.key, 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${name}@hellletlogged.local`, password: 'hellletlogged' }),
  })
  const { access_token: token } = await response.json() as { access_token?: string }
  if (!token) throw new Error(`${name} cannot sign in: run pnpm db:reset`)
  return token
}

async function remove(token: string, rows: string) {
  const { ok } = await fetch(`${config.url}/rest/v1/${rows}`, {
    method: 'DELETE', headers: { apikey: config.key, authorization: `Bearer ${token}` },
  })
  if (!ok) throw new Error(`These cannot be deleted: ${rows}`)
}

/** Deletes everything one of the tests' own users has. Row Level Security keeps it to them. */
export async function empty(name: 'tester' | 'importer'): Promise<void> {
  const token = await signIn(name)
  for (const table of ['matches', 'role_levels', 'clan_tags', 'player_progress']) await remove(token, `${table}?user_id=not.is.null`)
}

export const emptyTester = () => empty('tester')

/** Deletes the maps the tests add, all called Atlantis, once no match has them. */
export async function removeAtlantis(): Promise<void> {
  await remove(await signIn('admin'), 'maps?name=like.Atlantis*')
}
