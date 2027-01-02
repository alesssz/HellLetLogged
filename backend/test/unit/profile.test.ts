import { expect, test, vi } from 'vitest'
import type { ProfileRepository } from '../../src/repositories/profiles'
import { getProfile } from '../../src/services/profile'

test('a profile is created the first time a member enters', async () => {
  const created = { id: 'm', name: 'New player', isAdmin: false, sharesMatches: false }
  const profiles: ProfileRepository = {
    sharing: vi.fn(() => Promise.resolve([])),
    find: vi.fn<ProfileRepository['find']>().mockResolvedValueOnce(null).mockResolvedValueOnce(created),
    create: vi.fn<ProfileRepository['create']>().mockResolvedValue(undefined),
    update: vi.fn<ProfileRepository['update']>(),
  }
  expect(await getProfile(profiles, { id: 'm', email: 'member@example.test', isMember: true, isAdmin: false }))
    .toEqual({ ...created, email: 'member@example.test' })
  expect(profiles.create).toHaveBeenCalledExactlyOnceWith('m', 'New player')
})
