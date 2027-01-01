/** Runs the API on its own, without Next.js. */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createApi } from './index'

const PORT = 3301

const envFile = join(import.meta.dirname, '../../.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)

createApi(process.env).listen(PORT, 'localhost', () => {
  console.log(`API on http://localhost:${PORT}/api/health`)
})
