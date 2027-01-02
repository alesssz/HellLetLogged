import type { RequestHandler } from 'express'
import { getPlayer } from '../services/players'
import { authenticated } from './authenticate'

/** What is read from here on is of the player in the address, if they share it. */
export const readPlayer: RequestHandler = async (request, response, next) => {
  const access = authenticated(response)
  access.owner = (await getPlayer(access.session.profiles, request.params.player)).id
  next()
}
