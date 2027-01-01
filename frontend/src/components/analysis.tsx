import type { Match } from '@hell-let-logged/shared'
import type { ReactNode } from 'react'
import { filterMatches, type Filters } from '@/lib/matches'
import { useView } from '@/lib/views'
import { FilteredPage } from './filtered-page'
import { CHIP } from './filters'
import { useHistory } from './history'
import { Card } from './ui/card'

/** A page on the matches left by the filters, the same in every analysis. */
export function Analysis({ title, children }: { title: string, children: (matches: Match[], filters: Filters, onFilter: (filters: Filters) => void) => ReactNode }) {
  const history = useHistory()
  const [{ filters }, change] = useView('analyses')
  const matches = filterMatches(history, filters)
  const onFilter = (filters: Filters) => change({ filters })
  return (
    <FilteredPage title={title} matches={history} query={{ search: '', filters }} found={matches.length} onChange={onFilter}>
      {matches.length ? children(matches, filters, onFilter) : <Card>No match fits. Change the filters.</Card>}
    </FilteredPage>
  )
}

/** How many there are, and the ways to look at them. */
export function Controls({ about, children }: { about: string, children?: ReactNode }) {
  return (
    <div className="-my-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-muted-foreground">
      <p role="status">{about}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">{children}</div>
    </div>
  )
}

/** One of two ways to look at the same matches. */
export function Either({ names, second, onChoose }: { names: [string, string], second: boolean, onChoose: (second: boolean) => void }) {
  return (
    <div className="flex gap-1.5 text-foreground">
      {names.map((name, index) => <button key={name} type="button" aria-pressed={second === Boolean(index)} className={CHIP} onClick={() => onChoose(Boolean(index))}>{name}</button>)}
    </div>
  )
}
