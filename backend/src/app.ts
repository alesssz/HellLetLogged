import express, { type Express } from 'express'
import { handleErrors, notFound } from './middleware/errors'
import type { Connect } from './repositories/session'
import { routes } from './routes'

export function createApp(connect: Connect): Express {
  const app = express()
  app.disable('x-powered-by')
  // The address of who asks is the one written by the server in front: Next.js, or Vercel.
  app.set('trust proxy', 1)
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
