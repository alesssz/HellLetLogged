import type { MatchSummary } from '@hell-let-logged/shared'
import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { formatCount } from '@/lib/format'
import { FILTERS, NO_FILTERS, type Filters as Chosen, type Query } from '@/lib/matches'
import { CHIP, Filters } from './filters'
import { SidePanel } from './side-panel'
import { Button } from './ui/button'

/** A page on the matches the player chooses: the filters are beside it on a PC, and open from the bottom on a phone. */
export function FilteredPage({ title, tabs, matches, query, found, onChange, children }: {
  title: ReactNode
  /** Beside the title. */
  tabs?: ReactNode
  matches: MatchSummary[]
  query: Query
  /** How many matches are left. */
  found: number
  onChange: (filters: Chosen) => void
  children: ReactNode
}) {
  const { filters } = query
  const chosen = FILTERS.flatMap(filter => filters[filter].map(value => ({ filter, value })))
  const filtering = <Filters matches={matches} query={query} onChange={changes => onChange({ ...filters, ...changes })} />
  const clear = chosen.length > 0 && <Button variant="secondary" onClick={() => onChange(NO_FILTERS)}>Clear filters</Button>

  return (
    <SidePanel
      title={(
        <>
          {title}
          <Dialog.Root>
            <Dialog.Trigger asChild><Button variant="secondary" className="lg:hidden">{chosen.length ? `Filters (${chosen.length})` : 'Filters'}</Button></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-20 bg-black/60 lg:hidden" />
              <Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-20 flex max-h-[88dvh] flex-col rounded-t-2xl bg-card px-2.5 pt-5 pb-4 outline-none lg:hidden">
                <Dialog.Title className="px-2.5 pb-2 font-display text-3xl/none font-bold">Filters</Dialog.Title>
                {filtering}
                <div className="flex shrink-0 gap-3 border-t border-border px-2.5 pt-4">
                  {clear}
                  <Dialog.Close asChild><Button className="flex-1">{`See ${formatCount(found, 'match', 'matches')}`}</Button></Dialog.Close>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          {tabs}
        </>
      )}
      label="Filters"
      className="max-lg:hidden"
      panel={(
        <>
          {filtering}
          {clear && <div className="flex shrink-0 flex-col border-t border-border p-2 pt-3">{clear}</div>}
        </>
      )}
    >
      {chosen.length > 0 && (
        <div className="flex flex-wrap gap-2 lg:hidden">
          {chosen.map(({ filter, value }) => (
            <button key={filter + value} type="button" aria-label={`Remove ${value}`} aria-pressed className={CHIP} onClick={() => onChange({ ...filters, [filter]: filters[filter].filter(other => other !== value) })}>
              {`${value} ×`}
            </button>
          ))}
        </div>
      )}
      {children}
    </SidePanel>
  )
}
