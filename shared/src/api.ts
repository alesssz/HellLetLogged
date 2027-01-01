import { z } from 'zod'
import { KINDS, type ListName } from './lists'

/** What the API receives and returns: the same definitions check the forms and the requests. */

export const profileChangesSchema = z.strictObject({
  name: z.string().trim().min(1, 'Enter a name').max(60, 'Use at most 60 characters'),
  sharesMatches: z.boolean(),
}).partial().refine(changes => Object.keys(changes).length > 0, 'Nothing to change')

export const allowlistEntrySchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
})

export const listEntrySchema = (list: ListName) => z.strictObject({
  name: z.string().trim().min(1, 'Enter a name').max(60, 'Use at most 60 characters'),
  kind: z.enum(KINDS[list], 'Choose from the list'),
})

export const listEntryChangesSchema = (list: ListName) =>
  listEntrySchema(list).extend({ hidden: z.boolean() }).partial().refine(changes => Object.keys(changes).length > 0, 'Nothing to change')

export const clanTagSchema = z.strictObject({
  tag: z.string().trim().max(30, 'Use at most 30 characters').regex(/[\p{L}\p{N}]/u, 'Use at least a letter or a number'),
})

export type ProfileChanges = z.infer<typeof profileChangesSchema>

export interface Profile {
  id: string
  name: string
  isAdmin: boolean
  sharesMatches: boolean
}

/** The signed-in user's own profile: the email is never shown to others. */
export interface OwnProfile extends Profile {
  email: string
}

export interface AllowlistEntry {
  email: string
  createdAt: string
}

export type ApiErrorCode =
  | 'signed_out' | 'not_a_member' | 'not_an_administrator'
  | 'invalid' | 'not_found' | 'already_allowed' | 'own_email' | 'match_exists' | 'unconfirmed' | 'already_listed' | 'in_use' | 'unexpected'

export interface ApiErrorBody {
  error: { code: ApiErrorCode, message: string }
}
