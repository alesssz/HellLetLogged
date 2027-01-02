import type { Comparable, Match } from '@hell-let-logged/shared'
import Link from 'next/link'
import { fieldOf } from '@/lib/comparison'
import { formatCount, formatDate, formatList, formatValue } from '@/lib/format'
import { openedFrom } from '@/lib/origins'
import { usePlayer } from '@/lib/player'
import { heldBy, recordNameOf, type Best, type Found } from '@/lib/records'
import { cn } from '@/lib/utils'
import { Section } from './sections'
import { Card } from './ui/card'

const format = (id: Comparable, value: number) => formatValue(fieldOf(id), value)
const beaten = (id: Comparable, before: Best | null) => before ? `Before: ${format(id, before.value)} in match ${before.match.match}` : 'The first recorded'
const NEVER = 'Never in these matches'

function Which({ match: { match, date } }: { match: Match }) {
  return (
    <>
      <span className="underline decoration-input underline-offset-4">{`Match ${match}`}</span>
      {', '}
      <span className="whitespace-nowrap">{formatDate(date, { month: 'short' })}</span>
    </>
  )
}

/** One of those that matter most, large. */
export function MainRecord({ id, best }: Found) {
  const { at } = usePlayer()
  const look = 'flex flex-col rounded-2xl bg-card p-4 sm:px-6.5 sm:py-6'
  const name = <span className="text-muted-foreground">{recordNameOf(id)}</span>
  const figure = 'mt-1 mb-2 font-display text-[40px]/none font-extrabold text-primary sm:mb-3 sm:text-[56px]/none'
  if (!best) {
    return (
      <div className={look}>
        {name}
        <span className={figure}>–</span>
        <span className="text-base text-muted-foreground">{NEVER}</span>
      </div>
    )
  }
  const { value, match, before } = best
  return (
    <Link href={at(openedFrom('records', match))} className={cn(look, 'hover:bg-raised')}>
      {name}
      <span className={figure}>{format(id, value)}</span>
      <span className="max-sm:text-base"><Which match={match} /></span>
      <span className="mb-3.5 text-base/snug text-muted-foreground">{`${match.role}, ${match.map}`}</span>
      <span className="mt-auto border-t border-border pt-3 text-base/snug text-muted-foreground">{beaten(id, before)}</span>
    </Link>
  )
}

/** Records that open together, each leading to its match. */
export function RecordsSection({ title, found }: { title: string, found: Found[] }) {
  const { at } = usePlayer()
  const never = found.filter(({ best }) => !best).map(({ id }) => recordNameOf(id))
  return (
    <Section
      title={title}
      summary={found.filter(({ best }) => best).slice(0, 4).map(({ id, best }, index) => best && (
        <span key={id}>
          {`${index ? ', ' : ''}${recordNameOf(id)} `}
          <span className="text-foreground">{format(id, best.value)}</span>
        </span>
      ))}
    >
      <ul className="divide-y divide-border border-t border-border">
        {found.map(({ id, best }) => best && (
          <li key={id}>
            <Link href={at(openedFrom('records', best.match))} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 px-2 py-3 -outline-offset-2 hover:bg-raised @2xl:grid-cols-[1.1fr_6rem_1.9fr_1.4fr]">
              <span>{recordNameOf(id)}</span>
              <span className={cn('text-right font-display text-[27px]/none font-bold', title !== 'Worst' && 'text-primary')}>{format(id, best.value)}</span>
              <span className="@max-2xl:col-span-full @max-2xl:text-base/snug">
                <Which match={best.match} />
                <span className="block text-base/snug text-muted-foreground">
                  {`${best.match.role}, ${best.match.map}${best.equalled ? `. Equalled ${best.equalled === 1 ? 'once' : formatCount(best.equalled, 'time')} since` : ''}`}
                </span>
              </span>
              <span className="text-base/snug text-muted-foreground @max-2xl:col-span-full">{beaten(id, best.before)}</span>
            </Link>
          </li>
        ))}
        {never.length > 0 && <li className="px-2 pt-3 text-base text-muted-foreground">{`${NEVER}: ${formatList(never)}`}</li>}
      </ul>
    </Section>
  )
}

/** The notice of the records a match beat, as long as it holds them. */
export function Beaten({ match, matches }: { match: Match, matches: Match[] }) {
  const held = heldBy(match, matches)
  return held.length > 0 && (
    <Card className="@container border border-primary sm:px-8">
      <h2 className="mb-3 font-display text-[26px]/[1.1] font-bold text-primary">{`Match ${match.match} beat ${formatCount(held.length, 'record')}`}</h2>
      <ul className="divide-y divide-border border-t border-border">
        {held.map(({ id, value, before }) => (
          <li key={id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-2 @xl:grid-cols-[1fr_6rem_1.8fr]">
            <span>{recordNameOf(id)}</span>
            <span className="text-right font-display text-[27px]/none font-bold text-primary">{format(id, value)}</span>
            <span className="text-base text-muted-foreground @max-xl:col-span-full">{beaten(id, before)}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
