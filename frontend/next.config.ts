import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { NextConfig } from 'next'

const root = join(import.meta.dirname, '..')

// The site and the API share one file, at the root; online Vercel sets the variables.
const envFile = join(root, '.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)

const config: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ['@hell-let-logged/backend', '@hell-let-logged/shared'],
  turbopack: { root },
  outputFileTracingRoot: root,
  // Written into the pages: only values that anyone may see.
  env: {
    SUPABASE_URL: process.env.SUPABASE_URL ?? '',
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY ?? '',
    TEST_SIGN_IN: process.env.TEST_SIGN_IN ?? '',
  },
}

export default config
