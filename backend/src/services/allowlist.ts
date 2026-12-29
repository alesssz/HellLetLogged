import { AppError } from '../errors'
import type { AllowlistRepository } from '../repositories/allowlist'
import type { User } from '../repositories/session'

export async function allowEmail(allowlist: AllowlistRepository, email: string): Promise<void> {
  if (!await allowlist.add(email)) {
    throw new AppError(409, 'already_allowed', 'This email is already on the allowlist')
  }
}

export async function disallowEmail(allowlist: AllowlistRepository, user: User, email: string): Promise<void> {
  if (email === user.email) {
    throw new AppError(409, 'own_email', 'You cannot remove yourself: nobody could let you back in')
  }
  if (!await allowlist.remove(email)) {
    throw new AppError(404, 'not_found', 'This email is not on the allowlist')
  }
}
