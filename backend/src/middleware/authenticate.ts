import type { Request, RequestHandler, Response } from 'express'
import { AppError } from '../errors'
import type { Connect, Session, User } from '../repositories/session'

interface Authenticated {
  user: User
  session: Session
  /** Whose data is read: the user's own, unless the address is of another player. */
  owner: string
}

/** Lets through only who is signed in and on the allowlist, checked anew on every request. */
export function authenticate(connect: Connect): RequestHandler {
  return async (request, response, next) => {
    const [, token] = /^Bearer (\S+)$/.exec(request.headers.authorization ?? '') ?? []
    const session = token ? connect(token) : null
    const user = await session?.access()
    if (!session || !user) throw new AppError(401, 'signed_out', 'Sign in to continue')
    if (!user.isMember) throw new AppError(403, 'not_a_member', 'Your email is not on the allowlist')
    Object.assign(response.locals, { user, session, owner: user.id } satisfies Authenticated)
    next()
  }
}

export const requireAdmin: RequestHandler = (_request, response, next) => {
  if (!authenticated(response).user.isAdmin) {
    throw new AppError(403, 'not_an_administrator', 'Only the administrator can do this')
  }
  next()
}

export function authenticated(response: Response): Authenticated {
  return response.locals as Authenticated
}

export type Controller = (request: Request, response: Response) => Promise<void>
