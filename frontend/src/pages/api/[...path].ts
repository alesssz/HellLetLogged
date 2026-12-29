import { createApi } from '@hell-let-logged/backend'
import type { PageConfig } from 'next'

/** Hands Express every request under `/api`: the only place where Next.js and the backend meet. */
export default createApi(process.env)

// Express reads the body itself, and answers by itself.
export const config: PageConfig = { api: { bodyParser: false, externalResolver: true } }
