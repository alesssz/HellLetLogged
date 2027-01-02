import { clanTagSchema } from '@hell-let-logged/shared'
import { z } from 'zod'
import { authenticated, type Controller } from '../middleware/authenticate'
import { followClan, getTags, unfollowClan } from '../services/clans'

export const listTags: Controller = async (_request, response) => {
  const { owner, session } = authenticated(response)
  response.json(await getTags(session.clans, owner))
}

export const addTag: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  const { tag } = clanTagSchema.parse(request.body)
  await followClan(session.clans, user, tag)
  response.status(201).json({ tag })
}

export const removeTag: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  await unfollowClan(session.clans, user, z.string().parse(request.params.tag))
  response.status(204).end()
}
