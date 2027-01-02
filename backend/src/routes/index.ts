import { MAX_WORKBOOK_BYTES, WORKBOOK_TYPE } from '@hell-let-logged/shared'
import { json, raw, Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { addEmail, listEmails, removeEmail } from '../controllers/allowlist'
import { addTag, listTags, removeTag } from '../controllers/clans'
import { importWorkbook, previewImport } from '../controllers/history'
import { createEntry, deleteEntry, showLists, updateEntry } from '../controllers/lists'
import { createMatch, exportMatches, listMatches, listWholeMatches, removeMatch, replaceMatch, showMatch } from '../controllers/matches'
import { changeProfile, showProfile } from '../controllers/profile'
import { listPlayers, showPlayer } from '../controllers/players'
import { replaceProgress, showProgress } from '../controllers/progress'
import { AppError } from '../errors'
import { authenticate, requireAdmin, type Controller } from '../middleware/authenticate'
import { readPlayer } from '../middleware/read-player'
import type { Connect } from '../repositories/session'

/** From one address. The browser tests, with four players at once, stay below it. */
export const REQUESTS_A_MINUTE = 600

export function routes(connect: Connect): Router {
  const router = Router()
  router.use(rateLimit({
    windowMs: 60_000,
    limit: REQUESTS_A_MINUTE,
    handler: () => {
      throw new AppError(429, 'too_many_requests', 'Too many requests. Wait a minute and try again')
    },
  }))
  router.get('/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  // Everything below needs a member. The body is read only after that check.
  router.use(authenticate(connect), json())
  router.route('/me').get(showProfile).patch(changeProfile)

  /** The same for the user's own data and, under their address, for that of who shares. */
  const read = (path: string, controller: Controller) => router.get([path, `/players/:player${path}`], controller)
  router.get('/players', listPlayers)
  router.get('/players/:player', showPlayer)
  router.use('/players/:player', readPlayer)

  read('/matches', listMatches)
  read('/matches/all', listWholeMatches)
  read('/matches/:match', showMatch)
  router.post('/matches', createMatch)
  router.route('/matches/:match').put(replaceMatch).delete(removeMatch)
  router.get('/export', exportMatches)
  router.use('/import', raw({ type: WORKBOOK_TYPE, limit: MAX_WORKBOOK_BYTES }))
  router.post('/import/preview', previewImport)
  router.post('/import', importWorkbook)

  read('/progress', showProgress)
  router.put('/progress', replaceProgress)

  read('/clans', listTags)
  router.post('/clans', addTag)
  router.delete('/clans/:tag', removeTag)

  router.get('/lists', showLists)
  router.post('/lists/:list', requireAdmin, createEntry)
  router.route('/lists/:list/:name').all(requireAdmin).patch(updateEntry).delete(deleteEntry)

  router.use('/allowlist', requireAdmin)
  router.route('/allowlist').get(listEmails).post(addEmail)
  router.delete('/allowlist/:email', removeEmail)
  return router
}
