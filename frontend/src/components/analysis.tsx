import type { Match } from '@hell-let-logged/shared'
import type { ReactNode } from 'react'
import { filterMatches, type Filters } from '@/lib/matches'
import { useView } from '@/lib/views'
import { FilteredPage } from './filtered-page'
import { useHistory } from './history'
import { Card } from './ui/card'

/** A page on the matches left by the filters, the same in every analysis. */
export function Analysis({ title, children }: { title: string, children: (matches: Match[], filters: Filters) => ReactNode }) {
  const history = useHistory()
  const [{ filters }, change] = useView('analyses')
  const matches = filterMatches(history, filters)
  return (
    <FilteredPage title={title} matches={history} query={{ search: '', filters }} found={matches.length} onChange={filters => change({ filters })}>
      {matches.length ? children(matches, filters) : <Card>No match fits. Change the filters.</Card>}
    </FilteredPage>
  )
}
