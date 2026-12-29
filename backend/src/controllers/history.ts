import type { Request } from 'express'
import { z } from 'zod'
import { AppError } from '../errors'
import { authenticated, type Controller } from '../middleware/authenticate'
import type { Session, User } from '../repositories/session'
import { compare } from '../services/import'
import { readWorkbook } from '../workbook/read'

/** The numbers of the matches whose suspicious date stays as written: `?keepDates=12,34`. */
const keepDatesSchema = z.string().regex(/^\d+(,\d+)*$/).transform(list => list.split(',').map(Number)).default([])

async function compareFile(request: Request, { user, session }: { user: User, session: Session }, keepDates: number[]) {
  if (!Buffer.isBuffer(request.body)) throw new AppError(400, 'invalid', 'Send an Excel workbook (.xlsx)')
  const [existing, lists] = await Promise.all([session.history.read(user.id), session.lists.read()])
  return compare(existing, await readWorkbook(request.body, lists), keepDates)
}

export const previewImport: Controller = async (request, response) => {
  response.json((await compareFile(request, authenticated(response), [])).report)
}

export const importWorkbook: Controller = async (request, response) => {
  const access = authenticated(response)
  const { toAdd, report } = await compareFile(request, access, keepDatesSchema.parse(request.query.keepDates))
  await access.session.history.add(toAdd)
  response.json(report)
}
