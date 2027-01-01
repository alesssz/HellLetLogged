import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Filters } from '@/lib/matches'
import { changeView, PAGE } from '@/lib/views'

/** To the list, with these filters in place of those left there. */
export function MatchesLink({ filters, className, children }: { filters: Filters, className?: string, children: ReactNode }) {
  return <Link href="/matches" className={className} onClick={() => changeView('matches', { search: '', filters, shown: PAGE })}>{children}</Link>
}
