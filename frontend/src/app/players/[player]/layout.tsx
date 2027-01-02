'use client'

import type { Player } from '@hell-let-logged/shared'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { use, useEffect, useState } from 'react'
import { Loading } from '@/components/access-pages'
import { Message } from '@/components/message'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ApiError } from '@/lib/api'
import { api } from '@/lib/auth'
import { shownOf, ShownPlayer } from '@/lib/player'
import { messageOf } from '@/lib/utils'

/** The pages of another player are the user's own ones, which know from here whose matches to show. */
export default function PlayerLayout({ params, children }: LayoutProps<'/players/[player]'>) {
  const { player: id } = use(params)
  const pathname = usePathname()
  const [{ player, error }, setAnswer] = useState<{ player?: Player, error?: unknown }>({})

  // Asked on every page: the matches already loaded must go too, once they are no longer shared.
  useEffect(() => {
    api<Player>('GET', `/players/${id}`).then(player => setAnswer({ player }), (error: unknown) => setAnswer({ error }))
  }, [id, pathname])

  if (error instanceof ApiError && error.code === 'not_shared') return <NotShared />
  if (error) return <Message error={messageOf(error)} />
  if (!player) return <Loading />
  return <ShownPlayer value={shownOf(player)}>{children}</ShownPlayer>
}

function NotShared() {
  return (
    <div className="mx-auto flex max-w-250 flex-col gap-5.5">
      <h1>Not shared</h1>
      <Card className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4.5 sm:p-8">
        <div>
          <p>These matches are not shared.</p>
          <p className="text-muted-foreground">The player may have turned sharing off.</p>
        </div>
        <Link href="/players" className={buttonVariants()}>See the players</Link>
      </Card>
    </div>
  )
}
