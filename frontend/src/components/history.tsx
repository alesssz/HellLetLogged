'use client'

import { fromTable, type Match, type MatchTable } from '@hell-let-logged/shared'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/auth'
import { messageOf } from '@/lib/utils'
import { Loading } from './access-pages'
import { Message } from './message'
import { NoMatches } from './no-matches'

const Matches = createContext<Match[]>([])

/** Every match of the player, with every value. */
export const useHistory = () => useContext(Matches)

/** Loads the matches once for the pages it holds. */
export function History({ children }: { children: ReactNode }) {
  const [matches, setMatches] = useState<Match[]>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<MatchTable>('GET', '/matches/all').then(table => setMatches(fromTable(table)), (error: unknown) => setError(messageOf(error)))
  }, [])

  if (error) return <Message error={error} />
  if (!matches) return <Loading />
  return matches.length ? <Matches value={matches}>{children}</Matches> : <NoMatches />
}
