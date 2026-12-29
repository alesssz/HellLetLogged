// Writes .env for the local Supabase stack. An existing file is left as it is.
import { execFileSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const file = join(root, '.env')

if (existsSync(file)) {
  console.log('.env is already there: left as it is')
} else {
  const cli = join(root, 'node_modules/.bin/supabase')
  const status = JSON.parse(execFileSync(cli, ['status', '--output', 'json'], {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], shell: process.platform === 'win32',
  }))
  const values = {
    SUPABASE_URL: status.API_URL,
    SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY ?? status.ANON_KEY,
    TEST_SIGN_IN: 'true',
  }
  writeFileSync(file, Object.entries(values).map(([name, value]) => `${name}=${value}\n`).join(''))
  console.log('.env written for the local stack')
}
