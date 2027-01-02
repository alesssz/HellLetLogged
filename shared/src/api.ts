import { z } from 'zod'
import { KINDS, type ListName, type Lists } from './lists'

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

const day = z.iso.date('Enter a date').nullable()

/** What the player keeps by hand beside the matches. */
export const progressSchema = (lists: Lists) => z.strictObject({
  startedOn: day,
  hoursPlayed: z.number('Enter the hours as a number, such as 1234.5').min(0, 'Enter zero hours or more').max(99_999, 'Enter fewer hours').nullable(),
  /** The day the hours are of. */
  hoursOn: day,
  roleLevels: z.array(z.strictObject({
    role: z.enum(lists.role.map(({ name }) => name), 'Choose the role from the list'),
    level: z.int().min(1).max(10),
    reachedOn: day,
  })).refine(levels => new Set(levels.map(({ role }) => role)).size === levels.length, 'A role has one level'),
}).refine(
  ({ startedOn, hoursOn, roleLevels }) => [hoursOn, ...roleLevels.map(({ reachedOn }) => reachedOn)].every(date => !startedOn || !date || date >= startedOn),
  'No date can come before the day you started playing',
)

export type Progress = z.infer<ReturnType<typeof progressSchema>>
export type RoleLevel = Progress['roleLevels'][number]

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

/** A member who shares their matches, as the others see them. */
export interface Player {
  id: string
  name: string
}

export interface PlayerSummary extends Player {
  matches: number
  won: number
  kills: number
  deaths: number
  lastPlayed: string | null
}

export interface AllowlistEntry {
  email: string
  createdAt: string
}

export type ApiErrorCode =
  | 'signed_out' | 'not_a_member' | 'not_an_administrator'
  | 'invalid' | 'not_found' | 'not_shared' | 'already_allowed' | 'own_email' | 'match_exists' | 'unconfirmed' | 'already_listed' | 'in_use' | 'too_many_requests' | 'unexpected'

export interface ApiErrorBody {
  error: { code: ApiErrorCode, message: string }
}
