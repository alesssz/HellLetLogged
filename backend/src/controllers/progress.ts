import { progressSchema } from '@hell-let-logged/shared'
import { authenticated, type Controller } from '../middleware/authenticate'

export const showProgress: Controller = async (_request, response) => {
  const { user, session } = authenticated(response)
  response.json(await session.progress.read(user.id))
}

export const replaceProgress: Controller = async (request, response) => {
  const { session } = authenticated(response)
  const progress = progressSchema(await session.lists.read()).parse(request.body)
  await session.progress.save(progress)
  response.json(progress)
}
