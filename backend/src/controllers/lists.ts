import { LIST_NAMES, listEntryChangesSchema, listEntrySchema } from '@hell-let-logged/shared'
import { z } from 'zod'
import { authenticated, type Controller } from '../middleware/authenticate'
import { addEntry, changeEntry, getLists, removeEntry } from '../services/lists'

const listSchema = z.enum(LIST_NAMES, 'Not one of the lists')
const entrySchema = z.object({ list: listSchema, name: z.string() })

export const showLists: Controller = async (_request, response) => {
  response.json(await getLists(authenticated(response).session.lists))
}

export const createEntry: Controller = async (request, response) => {
  const list = listSchema.parse(request.params.list)
  response.status(201).json(await addEntry(authenticated(response).session.lists, list, listEntrySchema(list).parse(request.body)))
}

export const updateEntry: Controller = async (request, response) => {
  const { list, name } = entrySchema.parse(request.params)
  const changes = listEntryChangesSchema(list).parse(request.body)
  response.json(await changeEntry(authenticated(response).session.lists, list, name, changes))
}

export const deleteEntry: Controller = async (request, response) => {
  const { list, name } = entrySchema.parse(request.params)
  await removeEntry(authenticated(response).session.lists, list, name)
  response.status(204).end()
}
