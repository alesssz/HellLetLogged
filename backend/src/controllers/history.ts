import type { Request } from 'express'
import { z } from 'zod'
import { AppError } from '../errors'
import { authenticated, type Controller } from '../middleware/authenticate'
import type { Session, User } from '../repositories/session'
import { compare } from '../services/import'
import { readWorkbook } from '../workbook/read'

/** `?keepDates=12,34&moveClashes=true`. Without an answer, nothing already here changes. */
const answersSchema = z.object({
  keepDates: z.string().regex(/^\d+(,\d+)*$/).transform(list => new Set(list.split(',').map(Number))).optional(),
  moveClashes: z.literal('true').transform(() => true).optional(),
})

async function compareFile(request: Request, { user, session }: { user: User, session: Session }, answers: Parameters<typeof compare>[2]) {
  if (!Buffer.isBuffer(request.body)) throw new AppError(400, 'invalid', 'Send an Excel workbook (.xlsx)')
  const [existing, lists] = await Promise.all([session.history.read(user.id), session.lists.read()])
  return compare(existing, await readWorkbook(request.body, lists), answers)
}

export const previewImport: Controller = async (request, response) => {
  response.json((await compareFile(request, authenticated(response), { moveClashes: true })).report)
}

export const importWorkbook: Controller = async (request, response) => {
  const access = authenticated(response)
  const { toAdd, moves, report } = await compareFile(request, access, answersSchema.parse(request.query))
  await access.session.history.add(toAdd, moves)
  response.json(report)
}
