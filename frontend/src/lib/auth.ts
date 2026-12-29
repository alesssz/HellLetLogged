import { AuthClient } from '@supabase/auth-js'
import { createApiClient } from './api'

/** Supabase is used only to sign in. This client cannot query the database: data goes through the API. */
export const auth = new AuthClient({
  url: `${process.env.SUPABASE_URL}/auth/v1`,
  headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY ?? '' },
  storageKey: 'hell-let-logged-session',
  flowType: 'pkce',
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: true,
})

export const api = createApiClient(
  async () => (await auth.getSession()).data.session?.access_token ?? null,
  (...request) => fetch(...request),
)
