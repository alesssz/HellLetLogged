import { profileChangesSchema } from '@hell-let-logged/shared'
import { authenticated, type Controller } from '../middleware/authenticate'
import { getProfile, updateProfile } from '../services/profile'

export const showProfile: Controller = async (_request, response) => {
  const { user, session } = authenticated(response)
  response.json(await getProfile(session.profiles, user))
}

export const changeProfile: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  response.json(await updateProfile(session.profiles, user, profileChangesSchema.parse(request.body)))
}
