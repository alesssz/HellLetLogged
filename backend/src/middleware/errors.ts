import type { ApiErrorBody } from '@hell-let-logged/shared'
import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../errors'

export const notFound: RequestHandler = () => {
  throw new AppError(404, 'not_found', 'There is nothing at this address')
}

function toAppError(error: unknown): AppError | null {
  if (error instanceof AppError) return error
  if (error instanceof ZodError) return new AppError(400, 'invalid', error.issues.map(issue => issue.message).join('. '))
  // A body that is too large, or not JSON: Express marks what comes from the request.
  const status = error instanceof Error && 'status' in error ? Number(error.status) : 500
  if (status >= 400 && status < 500) return new AppError(status, 'invalid', 'The request cannot be read')
  return null
}

// Express tells error handlers from the others by their four parameters.
export const handleErrors: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error)
    return
  }
  const known = toAppError(error)
  if (!known) console.error(error)
  const { status, code, message } = known ?? new AppError(500, 'unexpected', 'Something went wrong. Try again')
  response.status(status).json({ error: { code, message } } satisfies ApiErrorBody)
}
