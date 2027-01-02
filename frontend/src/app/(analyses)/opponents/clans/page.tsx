'use client'

import type { Match } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Loading } from '@/components/access-pages'
import { Analysis } from '@/components/analysis'
import { ClanTags } from '@/components/clan-tags'
import { TONES } from '@/components/match-comparison'
import { Message } from '@/components/message'
import { OpponentControls, OpponentsTable } from '@/components/opponents-table'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { api } from '@/lib/auth'
import { formatCount, formatNumber } from '@/lib/format'
import { clanOf, differenceOf, opponentsOf, ordered, type Opponent } from '@/lib/opponents'
import { messageOf } from '@/lib/utils'
import { changeView, PAGE, useView } from '@/lib/views'

const listTags = () => api<string[]>('GET', '/clans')

export default function ClansPage() {
  const [tags, setTags] = useState<string[]>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listTags().then(setTags, (error: unknown) => setError(messageOf(error)))
  }, [])

  if (error) return <Message error={error} />
  if (!tags) return <Loading />
  return <Analysis title="Opponents">{matches => <Clans {...{ matches, tags }} onChange={async () => setTags(await listTags())} />}</Analysis>
}

function Clans({ matches, tags, onChange }: { matches: Match[], tags: string[], onChange: () => Promise<void> }) {
  const [{ order, clan }, change] = useView('opponents')
  const [editing, setEditing] = useState(!tags.length)
  const opponents = opponentsOf(matches)
  const met = ordered(tags.map(tag => clanOf(tag, opponents)).filter(({ players }) => players.length), order)

  return (
    <>
      <OpponentControls about={`${formatNumber(met.length)} met of the ${formatCount(tags.length, 'clan')} you follow`} order={order} onOrder={order => change({ order })} />
      <Card className="overflow-hidden px-0 pb-0 sm:px-0 sm:pt-8 sm:pb-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 sm:px-8">
          <p className="flex-1 basis-80 text-muted-foreground">By the tag in the nickname of your nemesis and your victim of each match.</p>
          <Button variant="secondary" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit tags'}</Button>
        </div>
        {editing && <ClanTags tags={tags} onChange={onChange} />}
        {met.length > 0 && (
          <OpponentsTable
            of="Clan"
            opponents={met}
            about={({ players }) => formatCount(players.length, 'player')}
            last={['Difference a match', clan => formatDifference(differenceOf(clan))]}
            open={clan}
            onOpen={clan => change({ clan })}
          >
            {({ players }) => <Members players={ordered(players, order)} />}
          </OpponentsTable>
        )}
      </Card>
    </>
  )
}

function formatDifference(difference: number | null): string {
  if (difference === null) return '–'
  const written = Math.abs(difference).toFixed(1)
  return written === '0.0' ? written : `${difference > 0 ? '+' : '−'}${written}`
}

/** The players the tag was found in, each leading to the matches with them. */
function Members({ players }: { players: Opponent[] }) {
  return (
    <ul className="gap-x-12 sm:columns-2">
      {players.map(({ name, nemesis, victim, killedYou, killed }) => (
        <li key={name} className="break-inside-avoid border-b border-border">
          <Link href="/opponents/players" className="grid grid-cols-[1fr_1.5rem_1.5rem] gap-2 py-1.5 text-right hover:text-primary" onClick={() => changeView('opponents', { search: name, player: name, shown: PAGE })}>
            <span className="text-left wrap-anywhere underline decoration-input underline-offset-4">{name}</span>
            {' '}
            <span className={TONES.worse}>{nemesis.length ? killedYou : '–'}</span>
            {' '}
            <span className={TONES.better}>{victim.length ? killed : '–'}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
