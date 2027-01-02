'use client'

import { isWon, type MatchSummary } from '@hell-let-logged/shared'
import { useEffect, useState } from 'react'
import { Loading } from '@/components/access-pages'
import { FilteredPage } from '@/components/filtered-page'
import { MatchRow } from '@/components/match-row'
import { Message } from '@/components/message'
import { NoMatches } from '@/components/no-matches'
import { Rows } from '@/components/rows'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { api } from '@/lib/auth'
import { formatCount, formatDate } from '@/lib/format'
import { selectMatches, SORTS, type Sort } from '@/lib/matches'
import { usePlayer } from '@/lib/player'
import { messageOf } from '@/lib/utils'
import { PAGE, useView } from '@/lib/views'

export default function MatchesPage() {
  const path = usePlayer().at('/matches')
  const [matches, setMatches] = useState<MatchSummary[]>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<MatchSummary[]>('GET', path).then(setMatches, (error: unknown) => setError(messageOf(error)))
  }, [path])

  if (error) return <Message error={error} />
  if (!matches) return <Loading />
  return matches.length ? <Matches matches={matches} /> : <NoMatches />
}

function Matches({ matches }: { matches: MatchSummary[] }) {
  const { worded } = usePlayer()
  const [view, change] = useView('matches')
  const { search, sort, shown } = view
  const selected = selectMatches(matches, view, sort)
  const visible = selected.slice(0, shown)
  const byDate = sort === 'Newest first' || sort === 'Oldest first'
  const groups = Object.entries(Object.groupBy(visible, ({ date }) => byDate ? date : ''))
  const won = Math.round(100 * selected.filter(({ result }) => isWon(result)).length / selected.length)

  return (
    <FilteredPage
      title={<h1 className="min-w-0 wrap-anywhere">{worded('Your matches')}</h1>}
      matches={matches}
      query={view}
      found={selected.length}
      onChange={filters => change({ filters })}
    >
      <Input type="search" aria-label="Search" placeholder="Map, role, server, player" value={search} onChange={event => change({ search: event.target.value })} />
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
    </FilteredPage>
  )
}
