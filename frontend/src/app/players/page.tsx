'use client'

import { killDeathRatio, type PlayerSummary } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Loading } from '@/components/access-pages'
import { Avatar } from '@/components/avatar'
import { Message } from '@/components/message'
import { ROW, Rows, RowText } from '@/components/rows'
import { useSession } from '@/components/session'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { api } from '@/lib/auth'
import { formatCount, formatDate, formatNumber } from '@/lib/format'
import { cn, messageOf } from '@/lib/utils'

export default function PlayersPage() {
  const { profile } = useSession()
  const [players, setPlayers] = useState<PlayerSummary[]>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<PlayerSummary[]>('GET', '/players').then(setPlayers, (error: unknown) => setError(messageOf(error)))
  }, [])

  if (error) return <Message error={error} />
  if (!players) return <Loading />
  return (
    <div className="mx-auto flex max-w-250 flex-col gap-5.5">
      <h1>Players</h1>
      {players.length
        ? (
            <>
              <Rows>{players.map(player => <PlayerRow key={player.id} player={player} />)}</Rows>
              {!profile.sharesMatches && (
                <p className="text-muted-foreground">
                  {'You are not sharing your matches. '}
                  <Link href="/profile" className="text-primary underline">Share them from your profile</Link>
                </p>
              )}
            </>
          )
        : (
            <Card className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4.5 sm:p-8">
              <div>
                <p>No other member shares their matches yet.</p>
                <p className="text-muted-foreground">Who turns on sharing in their profile appears here.</p>
              </div>
              {!profile.sharesMatches && <Link href="/profile" className={buttonVariants()}>Share yours</Link>}
            </Card>
          )}
    </div>
  )
}

function PlayerRow({ player: { id, name, matches, won, kills, deaths, lastPlayed } }: { player: PlayerSummary }) {
  return (
    <li>
      <Link href={`/players/${id}/matches`} className={cn(ROW, '-outline-offset-2 hover:bg-raised sm:px-6')}>
        <Avatar of={name} className="sm:size-12 sm:text-xl" />
        <RowText title={name}>
          <span className="sm:hidden">{formatCount(matches, 'match', 'matches')}</span>
          <span className="max-sm:hidden">{lastPlayed ? `Last match on ${formatDate(lastPlayed)}` : 'No matches yet'}</span>
        </RowText>
        {matches > 0 && (
          <>
            <Figure name="matches" className="max-sm:hidden">{formatNumber(matches)}</Figure>
            <Figure name="won">{`${Math.round(100 * won / matches)}%`}</Figure>
            <Figure name="K/D">{killDeathRatio(kills, deaths).toFixed(2)}</Figure>
          </>
        )}
      </Link>
    </li>
  )
}

function Figure({ name, className, children }: { name: string, className?: string, children: string }) {
  return (
    <p className={cn('min-w-14 text-right font-display text-[27px]/none font-bold sm:min-w-20', className)}>
      {children}
      <span className="block font-sans text-sm font-normal text-muted-foreground">{name}</span>
    </p>
  )
}
