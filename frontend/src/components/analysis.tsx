import type { Match } from '@hell-let-logged/shared'
import type { ComponentProps, ReactNode } from 'react'
import { filterMatches, type Filters } from '@/lib/matches'
import { useView } from '@/lib/views'
import { FilteredPage } from './filtered-page'
import { CHIP } from './filters'
import { useHistory } from './history'
import { PageViews, StatsTabs, StatsTitle } from './main-nav'
import { Card } from './ui/card'
import { Select } from './ui/select'

/** A page of Stats, on the matches left by the filters, the same in all of them. */
export function Analysis({ title, children }: { title: string, children: (matches: Match[], filters: Filters, onFilter: (filters: Filters) => void) => ReactNode }) {
  const history = useHistory()
  const [{ filters }, change] = useView('analyses')
  const matches = filterMatches(history, filters)
  const onFilter = (filters: Filters) => change({ filters })
  return (
    <FilteredPage title={<StatsTitle title={title} />} tabs={<StatsTabs />} matches={history} query={{ search: '', filters }} found={matches.length} onChange={onFilter}>
      <PageViews />
      {matches.length ? children(matches, filters, onFilter) : <Card>No match fits. Change the filters.</Card>}
    </FilteredPage>
  )
}

/** How many there are, and the ways to look at them. */
export function Controls({ about, children }: { about: string, children?: ReactNode }) {
  return (
    <div className="-my-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-muted-foreground">
      <p role="status">{about}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2">{children}</div>
    </div>
  )
}

/** A menu that is part of the text around it. */
export function OrderBy({ id, children, ...choice }: Pick<ComponentProps<typeof Select>, 'options' | 'value' | 'onChoose'> & { id: string, children?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center">
      <span aria-hidden className="shrink-0">Order by</span>
      <Select quiet id={id} label="Order by" className="mr-0 text-foreground" {...choice} />
      {children}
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
