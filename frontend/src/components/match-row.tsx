import { isWon, killDeathRatio, type MatchSummary } from '@hell-let-logged/shared'
import Link from 'next/link'
import { usePlayer } from '@/lib/player'
import { cn } from '@/lib/utils'
import { Landscape } from './landscape'
import { ROW, RowText } from './rows'

/** The five sectors of a match: the player's from the left, the other side's from the right. */
function Front({ result, large }: { result: string, large?: boolean }) {
  const [own = 0, theirs = 0] = result.split('-').map(Number)
  return (
    <span aria-hidden className={cn('flex gap-[3px]', large && 'gap-1.5')}>
      {Array.from({ length: 5 }, (_, sector) => (
        <span
          key={sector}
          className={cn(
            'h-[19px] w-[13px] bg-input [clip-path:polygon(0_0,72%_0,100%_50%,72%_100%,0_100%,28%_50%)]',
            large && 'h-11 w-7.5 max-sm:h-8 max-sm:w-5.5',
            sector < own ? 'bg-won' : sector >= 5 - theirs && '-scale-x-100 bg-lost',
          )}
        />
      ))}
    </span>
  )
}

export function Outcome({ result, large }: { result: string, large?: boolean }) {
  const won = isWon(result)
  return (
    <div className={cn('flex items-center gap-3.5', !large && 'max-sm:flex-col max-sm:items-end max-sm:gap-1')}>
      <Front result={result} large={large} />
      <span className={cn('w-16 font-display text-xl/none font-bold max-sm:w-auto', won ? 'text-won-text' : 'text-lost-text', large && 'w-auto text-[44px]/none max-sm:text-4xl/none')}>
        {`${won ? 'Won' : 'Lost'} ${result.replace('-', '–')}`}
      </span>
    </div>
  )
}

export function MatchRow({ match: { match, map, role, type, result, infantryKills, deaths } }: { match: MatchSummary }) {
  return (
    <li>
      <Link href={usePlayer().at(`/matches/${match}`)} className={cn(ROW, '-outline-offset-2 hover:bg-raised')}>
        <Landscape map={map} loading="lazy" className="size-14 rounded-[10px] sm:size-15" />
        <RowText title={map}>
          {role}
          <span className="max-sm:hidden">{`, ${type}`}</span>
        </RowText>
        <Outcome result={result} />
        <p className="w-14 text-right font-display text-[27px]/none font-bold max-sm:hidden">
          {killDeathRatio(infantryKills, deaths).toFixed(2)}
          <span className="block font-sans text-sm font-normal text-muted-foreground">K/D</span>
        </p>
      </Link>
    </li>
  )
}
