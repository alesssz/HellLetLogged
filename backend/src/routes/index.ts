import { MAX_WORKBOOK_BYTES, WORKBOOK_TYPE } from '@hell-let-logged/shared'
import { json, raw, Router } from 'express'
import { addEmail, listEmails, removeEmail } from '../controllers/allowlist'
import { addTag, listTags, removeTag } from '../controllers/clans'
import { importWorkbook, previewImport } from '../controllers/history'
import { createEntry, deleteEntry, showLists, updateEntry } from '../controllers/lists'
import { createMatch, exportMatches, listMatches, listWholeMatches, removeMatch, replaceMatch, showMatch } from '../controllers/matches'
import { changeProfile, showProfile } from '../controllers/profile'
import { replaceProgress, showProgress } from '../controllers/progress'
import { authenticate, requireAdmin } from '../middleware/authenticate'
import type { Connect } from '../repositories/session'

export function routes(connect: Connect): Router {
  const router = Router()
  router.get('/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  // Everything below needs a member. The body is read only after that check.
  router.use(authenticate(connect), json())
  router.route('/me').get(showProfile).patch(changeProfile)

  router.route('/matches').get(listMatches).post(createMatch)
  router.get('/matches/all', listWholeMatches)
  router.route('/matches/:match').get(showMatch).put(replaceMatch).delete(removeMatch)
  router.get('/export', exportMatches)
  router.use('/import', raw({ type: WORKBOOK_TYPE, limit: MAX_WORKBOOK_BYTES }))
  router.post('/import/preview', previewImport)
  router.post('/import', importWorkbook)

  router.route('/progress').get(showProgress).put(replaceProgress)

  router.route('/clans').get(listTags).post(addTag)
  router.delete('/clans/:tag', removeTag)

  router.get('/lists', showLists)
  router.post('/lists/:list', requireAdmin, createEntry)
  router.route('/lists/:list/:name').all(requireAdmin).patch(updateEntry).delete(deleteEntry)

  router.use('/allowlist', requireAdmin)
  router.route('/allowlist').get(listEmails).post(addEmail)
  router.delete('/allowlist/:email', removeEmail)
  return router
}
