import type { Player } from '@hell-let-logged/shared'
import { z } from 'zod'
import { AppError } from '../errors'
import type { ProfileRepository } from '../repositories/profiles'

/** Row Level Security hides who does not share: here they are the same as who does not exist. */
export async function getPlayer(profiles: ProfileRepository, asked: unknown): Promise<Player> {
  const { data: id } = z.uuid().safeParse(asked)
  const profile = id ? await profiles.find(id) : null
  if (!profile) throw new AppError(404, 'not_shared', 'These matches are not shared. The player may have turned sharing off')
  return { id: profile.id, name: profile.name }
}
