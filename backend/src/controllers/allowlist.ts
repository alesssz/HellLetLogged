import { allowlistEntrySchema } from '@hell-let-logged/shared'
import { authenticated, type Controller } from '../middleware/authenticate'
import { allowEmail, disallowEmail } from '../services/allowlist'

export const listEmails: Controller = async (_request, response) => {
  response.json(await authenticated(response).session.allowlist.list())
}

export const addEmail: Controller = async (request, response) => {
  const { email } = allowlistEntrySchema.parse(request.body)
  await allowEmail(authenticated(response).session.allowlist, email)
  response.status(201).json({ email })
}

export const removeEmail: Controller = async (request, response) => {
  const { user, session } = authenticated(response)
  const { email } = allowlistEntrySchema.parse({ email: request.params.email })
  await disallowEmail(session.allowlist, user, email)
  response.status(204).end()
}
