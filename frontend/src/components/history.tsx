'use client'

import { fromTable, type Match, type MatchTable } from '@hell-let-logged/shared'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/auth'
import { filterMatches, type Filters } from '@/lib/matches'
import { usePlayer } from '@/lib/player'
import { compareWithUsual } from '@/lib/to-improve'
import { messageOf } from '@/lib/utils'
import { Loading } from './access-pages'
import { Message } from './message'
import { NoMatches } from './no-matches'

const Matches = createContext<Match[]>([])

/** Every match of the player, with every value. */
export const useHistory = () => useContext(Matches)

/** The K/D of each pair of map and role beside the usual one. With a map chosen there would be no others to compare it with. */
export const useCompared = (matches: Match[], filters: Filters) => compareWithUsual(matches, filterMatches(useHistory(), filters, ['map']))

/** Far larger than a single match, which never waits for it. */
export const everyMatch = async (path: string) => fromTable(await api<MatchTable>('GET', path))

/** Loads the matches once for the pages it holds. */
export function History({ children }: { children: ReactNode }) {
  const path = usePlayer().at('/matches/all')
  const [matches, setMatches] = useState<Match[]>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    everyMatch(path).then(setMatches, (error: unknown) => setError(messageOf(error)))
  }, [path])

  if (error) return <Message error={error} />
  if (!matches) return <Loading />
  return matches.length ? <Matches value={matches}>{children}</Matches> : <NoMatches />
}
