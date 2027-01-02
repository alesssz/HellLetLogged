import type { Match } from '@hell-let-logged/shared'

/** The pages that open a match and get the player back, apart from the list of matches. */
export const ORIGINS = {
  records: { to: 'Records', href: '/records' },
  players: { to: 'Opponents', href: '/opponents/players' },
}

export const openedFrom = (origin: keyof typeof ORIGINS, { match }: Match) => `/matches/${match}?from=${origin}`
