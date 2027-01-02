import { AppError } from '../errors'
import type { ClanRepository } from '../repositories/clans'
import type { User } from '../repositories/session'

export async function getTags(clans: ClanRepository, owner: string): Promise<string[]> {
  return (await clans.tags(owner)).toSorted((a, b) => a.localeCompare(b))
}

/** A tag is found in any case, so the same one written otherwise would count twice. */
export async function followClan(clans: ClanRepository, user: User, tag: string): Promise<void> {
  const taken = (await clans.tags(user.id)).find(other => other.toLowerCase() === tag.toLowerCase())
  if (taken) throw new AppError(409, 'already_listed', `You already follow “${taken}”`)
  await clans.add(tag)
}

export async function unfollowClan(clans: ClanRepository, user: User, tag: string): Promise<void> {
  if (!await clans.remove(user.id, tag)) throw new AppError(404, 'not_found', `You do not follow “${tag}”`)
}
