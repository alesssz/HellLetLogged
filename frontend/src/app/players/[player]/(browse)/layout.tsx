import type { ReactNode } from 'react'
import { PlayerBar } from '@/components/main-nav'

/** Every page of a player but a single match, whose bar leads back to the list. */
export default function BrowseLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PlayerBar />
      {children}
    </>
  )
}
