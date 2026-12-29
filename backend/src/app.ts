import express, { type Express } from 'express'
import { handleErrors, notFound } from './middleware/errors'
import type { Connect } from './repositories/session'
import { routes } from './routes'

export function createApp(connect: Connect): Express {
  const app = express()
  app.disable('x-powered-by')
  // Answers belong to one user: nothing on the way may keep them.
  app.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store')
    next()
  })
  app.use('/api', routes(connect))
  app.use(notFound)
  app.use(handleErrors)
  return app
}
