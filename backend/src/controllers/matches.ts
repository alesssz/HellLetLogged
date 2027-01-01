import { matchSchema, toTable, WORKBOOK_TYPE } from '@hell-let-logged/shared'
import type { Request } from 'express'
import { z } from 'zod'
import { AppError } from '../errors'
import { authenticated, type Controller } from '../middleware/authenticate'
import type { Session } from '../repositories/session'
import { addMatch, changeMatch, deleteMatch, getMatch } from '../services/matches'
import { writeWorkbook } from '../workbook/write'

const numberSchema = z.coerce.number('Not the number of a match').pipe(z.int32('Not the number of a match'))
/** `?confirmed=true` once the player has seen the warnings. */
const confirmedSchema = z.stringbool().default(false)

const matchOf = async (request: Request, { lists }: Session) => matchSchema(await lists.read()).parse(request.body)

export const listMatches: Controller = async (_request, response) => {
  const { user, session } = authenticated(response)
  response.json(await session.matches.summaries(user.id))
}

export const listWholeMatches: Controller = async (_request, response) => {
  const { user, session } = authenticated(response)
  response.json(toTable(await session.matches.full(user.id)))
}

export const showMatch: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  response.json(await getMatch(session.matches, user, numberSchema.parse(request.params.match)))
}

export const createMatch: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  const match = await matchOf(request, session)
  await addMatch(session.matches, user, match, confirmedSchema.parse(request.query.confirmed))
  response.status(201).json(match)
}

export const replaceMatch: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  const match = await matchOf(request, session)
  await changeMatch(session.matches, user, numberSchema.parse(request.params.match), match, confirmedSchema.parse(request.query.confirmed))
  response.json(match)
}

export const removeMatch: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  await deleteMatch(session.matches, user, numberSchema.parse(request.params.match))
  response.status(204).end()
}

/** Every match, or `?from=12` for that one and the later ones. */
export const exportMatches: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  const from = numberSchema.default(0).parse(request.query.from)
  const [matches, lists] = await Promise.all([session.matches.full(user.id, from), session.lists.read()])
  if (!matches.length) throw new AppError(404, 'not_found', 'There are no matches to export')
  response.type(WORKBOOK_TYPE).send(await writeWorkbook(matches.toReversed(), lists.role))
}
