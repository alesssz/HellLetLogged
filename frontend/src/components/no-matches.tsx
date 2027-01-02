import Link from 'next/link'
import { usePlayer } from '@/lib/player'
import { Scene } from './scene'
import { buttonVariants } from './ui/button'

export function NoMatches() {
  const { name, worded } = usePlayer()
  if (name) return <p>{`${worded('you')} has no matches yet.`}</p>
  return (
    <Scene landscape="steppe-dawn" title="No matches yet">
      <p>Bring your history from the Excel workbook, or start from the matches you just played.</p>
      <Link href="/matches/new" className={buttonVariants({ className: 'self-start' })}>Add matches</Link>
    </Scene>
  )
}
