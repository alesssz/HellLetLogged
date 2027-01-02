import { authenticated, type Controller } from '../middleware/authenticate'
import { getPlayer } from '../services/players'

export const listPlayers: Controller = async (_request, response) => {
  response.json(await authenticated(response).session.profiles.sharing())
}

export const showPlayer: Controller = async (request, response) => {
  response.json(await getPlayer(authenticated(response).session.profiles, request.params.player))
}
