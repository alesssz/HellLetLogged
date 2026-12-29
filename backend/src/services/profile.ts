import type { OwnProfile, ProfileChanges } from '@hell-let-logged/shared'
import type { ProfileRepository } from '../repositories/profiles'
import type { User } from '../repositories/session'

const DEFAULT_NAME = 'New player'

/** A member has no profile until they first enter, as only then is there an account to attach it to. */
export async function getProfile(profiles: ProfileRepository, user: User): Promise<OwnProfile> {
  let profile = await profiles.find(user.id)
  if (!profile) {
    await profiles.create(user.id, DEFAULT_NAME)
    profile = await profiles.find(user.id)
  }
  if (!profile) throw new Error('The profile just created cannot be read')
  return { ...profile, email: user.email }
}

export async function updateProfile(profiles: ProfileRepository, user: User, changes: ProfileChanges): Promise<OwnProfile> {
  await getProfile(profiles, user)
  return { ...await profiles.update(user.id, changes), email: user.email }
}
