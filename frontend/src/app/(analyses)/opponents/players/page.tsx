'use client'

import type { Match } from '@hell-let-logged/shared'
import Link from 'next/link'
import { Analysis } from '@/components/analysis'
import { OpponentControls, OpponentsTable } from '@/components/opponents-table'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatCount, formatDate, formatNumber } from '@/lib/format'
import { plain } from '@/lib/matches'
import { opponentsOf, ordered, type Opponent } from '@/lib/opponents'
import { openedFrom } from '@/lib/origins'
import { usePlayer } from '@/lib/player'
import { PAGE, useView } from '@/lib/views'

export default function PlayersPage() {
  return <Analysis title="Opponents">{matches => <Players matches={matches} />}</Analysis>
}

function Players({ matches }: { matches: Match[] }) {
  const { worded } = usePlayer()
  const [{ order, search, shown, player }, change] = useView('opponents')
  const opponents = opponentsOf(matches)
  const again = opponents.filter(({ matches }) => matches.length > 1).length
  const found = ordered(opponents.filter(({ name }) => plain(name).includes(plain(search.trim()))), order)

  return (
    <>
      <OpponentControls about={`${formatCount(opponents.length, 'player')}, ${formatNumber(again)} met again`} order={order} onOrder={order => change({ order })} />
      <Card className="overflow-hidden px-0 pb-0 sm:px-0 sm:pt-8 sm:pb-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 sm:px-8">
          <p className="flex-1 basis-80 text-muted-foreground">{worded('Your nemesis and victim of each match. Who changes nickname counts as another player.')}</p>
          <Input type="search" aria-label="Find a nickname" placeholder="Find a nickname" value={search} className="sm:w-64" onChange={event => change({ search: event.target.value, shown: PAGE })} />
        </div>
        {found.length
          ? (
              <OpponentsTable
                of="Player"
                opponents={found.slice(0, shown)}
                last={['Last met', ({ matches }) => formatDate(matches[0]?.date ?? '', { month: 'short' })]}
                open={player}
                onOpen={player => change({ player })}
              >
                {opponent => <Meetings opponent={opponent} />}
              </OpponentsTable>
            )
          : <p className="border-t border-border px-4 py-5 sm:px-8">Nobody with that nickname in these matches.</p>}
      </Card>
      {found.length > shown && <Button variant="secondary" className="self-start" onClick={() => change({ shown: shown + PAGE })}>Show more</Button>}
    </>
  )
}

/** The matches with a player, each with what happened between them. */
function Meetings({ opponent: { nemesis, victim, matches } }: { opponent: Opponent }) {
  const { at, worded } = usePlayer()
  return (
    <ul className="divide-y divide-border">
      {matches.map(match => (
        <li key={match.match}>
          <Link href={at(openedFrom('players', match))} className="flex flex-wrap justify-between gap-x-6 py-2 hover:text-primary">
            <span>
              <span className="underline decoration-input underline-offset-4">{`Match ${match.match}`}</span>
              {`, ${formatDate(match.date, { month: 'short' })}, ${match.map}`}
            </span>
            <span className="text-muted-foreground">
              {[
                ...nemesis.includes(match) ? [`${worded('killed you')} ${formatCount(match.nemesisKills ?? 0, 'time')}`] : [],
                ...victim.includes(match) ? [`${worded('killed by you')} ${formatCount(match.victimKills ?? 0, 'time')}`] : [],
              ].join(', ')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
