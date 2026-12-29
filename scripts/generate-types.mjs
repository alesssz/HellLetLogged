// Writes the TypeScript types of the local database, for the repositories.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const types = execFileSync(join(root, 'node_modules/.bin/supabase'), ['gen', 'types', 'typescript', '--local', '--schema', 'public'], {
  cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32',
})
writeFileSync(join(root, 'backend/src/database.types.ts'), types)
