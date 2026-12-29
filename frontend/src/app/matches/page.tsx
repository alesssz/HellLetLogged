'use client'

import { isWon, type MatchSummary } from '@hell-let-logged/shared'
import Link from 'next/link'
import { Dialog } from 'radix-ui'
import { useEffect, useState } from 'react'
import { Loading } from '@/components/access-pages'
import { CHIP, Filters } from '@/components/filters'
import { MatchRow } from '@/components/match-row'
import { Message } from '@/components/message'
import { Rows } from '@/components/rows'
import { Scene } from '@/components/scene'
import { SidePanel } from '@/components/side-panel'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { api } from '@/lib/auth'
import { formatCount, formatDate } from '@/lib/format'
import { FILTERS, NO_FILTERS, selectMatches, SORTS, type Filter, type Sort } from '@/lib/matches'
import { messageOf } from '@/lib/utils'

const PAGE = 50

/** The list as the player left it, to find it again after opening a match. */
let lastView = { search: '', filters: NO_FILTERS, sort: 'Newest first' as Sort, shown: PAGE }

export default function MatchesPage() {
  const [matches, setMatches] = useState<MatchSummary[]>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<MatchSummary[]>('GET', '/matches').then(setMatches, (error: unknown) => setError(messageOf(error)))
  }, [])

  if (error) return <Message error={error} />
  if (!matches) return <Loading />
  return matches.length ? <Matches matches={matches} /> : <NoMatches />
}

function NoMatches() {
  return (
    <Scene landscape="steppe-dawn" title="No matches yet">
      <p>Bring your history from the Excel workbook, or start from the matches you just played.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/import" className={buttonVariants()}>Import from Excel</Link>
        <Link href="/matches/new" className={buttonVariants({ variant: 'secondary' })}>Add matches</Link>
      </div>
    </Scene>
  )
}

function Matches({ matches }: { matches: MatchSummary[] }) {
  const [view, setView] = useState(lastView)
  const { filters, sort, shown } = view

  // Two changes can come from one click.
  function change(changes: Partial<typeof view>) {
    lastView = { ...lastView, ...changes }
    setView(lastView)
  }

  const selected = selectMatches(matches, view, sort)
  const visible = selected.slice(0, shown)
  const byDate = sort === 'Newest first' || sort === 'Oldest first'
  const groups = Object.entries(Object.groupBy(visible, ({ date }) => byDate ? date : ''))
  const chosen = FILTERS.flatMap(filter => filters[filter].map(value => ({ filter, value })))
  const won = Math.round(100 * selected.filter(({ result }) => isWon(result)).length / selected.length)

  const pick = (filter: Filter, choices: string[]) => change({ filters: { ...lastView.filters, [filter]: choices } })
  const filtering = <Filters matches={matches} query={view} onChange={pick} />
  const clear = chosen.length > 0 && <Button variant="secondary" onClick={() => change({ filters: NO_FILTERS })}>Clear filters</Button>

  return (
    <SidePanel
      title={<h1>Your matches</h1>}
      label="Filters"
      className="max-lg:hidden"
      panel={(
        <>
          {filtering}
          {clear && <div className="flex shrink-0 flex-col border-t border-border p-2 pt-3">{clear}</div>}
        </>
      )}
    >
      <div className="flex gap-3">
        <Input type="search" aria-label="Search" placeholder="Map, role, server, player" value={view.search} onChange={event => change({ search: event.target.value })} />
        <Dialog.Root>
          <Dialog.Trigger asChild><Button variant="secondary" className="lg:hidden">{chosen.length ? `Filters (${chosen.length})` : 'Filters'}</Button></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-20 bg-black/60 lg:hidden" />
            <Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-20 flex max-h-[88dvh] flex-col rounded-t-2xl bg-card px-2.5 pt-5 pb-4 outline-none lg:hidden">
              <Dialog.Title className="px-2.5 pb-2 font-display text-3xl/none font-bold">Filters</Dialog.Title>
              {filtering}
              <div className="flex shrink-0 gap-3 border-t border-border px-2.5 pt-4">
                {clear}
                <Dialog.Close asChild><Button className="flex-1">{`See ${formatCount(selected.length, 'match', 'matches')}`}</Button></Dialog.Close>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
      {chosen.length > 0 && (
        <div className="flex flex-wrap gap-2 lg:hidden">
          {chosen.map(({ filter, value }) => (
            <button key={filter + value} type="button" aria-label={`Remove ${value}`} aria-pressed className={CHIP} onClick={() => pick(filter, filters[filter].filter(other => other !== value))}>
              {`${value} ×`}
            </button>
          ))}
        </div>
      )}
      <div className="-my-2 flex items-center justify-between gap-4 text-muted-foreground">
        <p role="status">{selected.length ? `${formatCount(selected.length, 'match', 'matches')}, ${won}% won` : 'No match fits. Change the search or the filters.'}</p>
        <Select quiet id="sort" label="Sort" options={SORTS} value={sort} onChoose={choice => change({ sort: choice as Sort })} />
      </div>
      {groups.map(([date, played]) => (
        <section key={date}>
          {date && <h2 className="mb-2.5 ml-1 font-medium text-muted-foreground">{formatDate(date, { weekday: 'long' })}</h2>}
          <Rows>{played?.map(match => <MatchRow key={match.match} match={match} />)}</Rows>
        </section>
      ))}
      {selected.length > shown && <Button variant="secondary" className="self-start" onClick={() => change({ shown: shown + PAGE })}>Show more</Button>}
    </SidePanel>
  )
}
