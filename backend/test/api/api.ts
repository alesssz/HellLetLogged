import { afterAll } from 'vitest'
import { createApp } from '../../src/app'
import { connectTo } from '../../src/repositories/session'
import { config } from '../local'
import { start } from '../start'

export const api = await start(createApp(connectTo(config)))
afterAll(() => api.close())
