import type { Express } from 'express'
import { createApp } from './app'
import { readConfig } from './config'
import { connectTo } from './repositories/session'

/** The whole API, ready to receive requests under `/api`. */
export function createApi(env: Record<string, string | undefined>): Express {
  return createApp(connectTo(readConfig(env)))
}
