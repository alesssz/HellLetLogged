import { warningsFor, type Match } from '@hell-let-logged/shared'
import { AppError } from '../errors'
import type { MatchRepository } from '../repositories/matches'
import type { User } from '../repositories/session'

/** Refuses a match that is probably wrong, until the player says it is right. */
async function askToConfirm(matches: MatchRepository, user: User, match: Match, replaced?: number) {
  const others = (await matches.onDay(user.id, match.date)).filter(other => other.match !== replaced)
  const warnings = warningsFor(match, others)
  if (warnings.length) throw new AppError(409, 'unconfirmed', warnings.map(({ message }) => message).join('. '))
}

const taken = ({ match }: Match) => new AppError(409, 'match_exists', `You already have a match ${match}`)
const notFound = (number: number) => new AppError(404, 'not_found', `There is no match ${number}`)

export async function getMatch(matches: MatchRepository, owner: string, number: number): Promise<Match> {
  const match = await matches.find(owner, number)
  if (!match) throw notFound(number)
  return match
}

export async function addMatch(matches: MatchRepository, user: User, match: Match, confirmed: boolean): Promise<void> {
  if (!confirmed) await askToConfirm(matches, user, match)
  if (!await matches.add(match)) throw taken(match)
}

export async function changeMatch(matches: MatchRepository, user: User, number: number, match: Match, confirmed: boolean): Promise<void> {
  await getMatch(matches, user.id, number)
  if (!confirmed) await askToConfirm(matches, user, match, number)
  if (!await matches.replace(user.id, number, match)) throw taken(match)
}

export async function deleteMatch(matches: MatchRepository, user: User, number: number): Promise<void> {
  if (!await matches.remove(user.id, number)) throw notFound(number)
}
