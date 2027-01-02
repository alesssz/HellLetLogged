import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Filters } from '@/lib/matches'
import { usePlayer } from '@/lib/player'
import { PAGE, useView } from '@/lib/views'

/** To the list, with these filters in place of those left there. */
export function MatchesLink({ filters, className, children }: { filters: Filters, className?: string, children: ReactNode }) {
  const [, change] = useView('matches')
  return <Link href={usePlayer().at('/matches')} className={className} onClick={() => change({ search: '', filters, shown: PAGE })}>{children}</Link>
}
