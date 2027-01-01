import { totalOf, type Match } from '@hell-let-logged/shared'
import { cn } from '@/lib/utils'

export const wonOf = (matches: Match[]) => totalOf(matches, 'won').value ?? 0

/** The matches won and lost, one beside the other. The figures are always written next to it. */
export function WonBar({ matches, width = 1, className }: {
  matches: Match[]
  /** Out of one, to compare how many matches the bars stand for. */
  width?: number
  className?: string
}) {
  const won = wonOf(matches)
  const lost = matches.length - won
  return (
    <span aria-hidden className={cn('flex h-2 min-w-1 gap-0.5 *:rounded-xs', className)} style={{ width: `${100 * width}%` }}>
      {won > 0 && <span className="bg-won" style={{ flexGrow: won }} />}
      {lost > 0 && <span className="bg-lost" style={{ flexGrow: lost }} />}
    </span>
  )
}
