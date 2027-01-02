import type { Match } from '@hell-let-logged/shared'
import { DropdownMenu } from 'radix-ui'
import { CRITERIA, FEW, fieldOf, figureNameOf, highlights, similarTo, type Comparison, type Criterion, type Highlight } from '@/lib/comparison'
import { formatAverage, formatCount, formatList, formatValue } from '@/lib/format'
import { usePlayer } from '@/lib/player'
import { cn } from '@/lib/utils'
import { Card } from './ui/card'
import { POPUP, QUIET, TRIGGER } from './ui/select'

export const TONES = { better: 'text-won-text', worse: 'text-lost-text' }

/** An arrow on the values far from the average, and nothing on the others. */
export function Unusual({ comparison }: { comparison: Comparison | null }) {
  if (!comparison?.unusual) return null
  const { side, tone } = comparison
  return (
    <>
      <span role="img" aria-label={`${side} than usual`} className={cn('text-sm', tone ? TONES[tone] : 'text-muted-foreground')}>
        {side === 'higher' ? '▲' : '▼'}
      </span>
      {' '}
    </>
  )
}

/** Which matches the averages come from, and a menu to change what they share with this one. */
export function ComparedWith({ match, matches, others, same, chosen, onChange }: {
  match: Match
  matches: Match[]
  others: Match[]
  same: Criterion[]
  /** By the player. Otherwise the app left something out when too few matches were alike. */
  chosen: boolean
  onChange: (same: Criterion[]) => void
}) {
  const { worded } = usePlayer()
  const leftOut = CRITERIA.filter(criterion => !same.includes(criterion))
  const alike = similarTo(match, matches, [...CRITERIA]).length
  return (
    <>
      <p className="min-w-0 wrap-anywhere">
        {`Averages of ${worded('your')} ${formatCount(others.length, 'other match', 'other matches')}${same.length ? ` with the same ${formatList(same)}` : ''}.`}
        {others.length < FEW && ' Too few to tell what is unusual.'}
      </p>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className={cn(TRIGGER, QUIET, '-my-2.5 shrink-0')}>Compare by</DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" alignOffset={12} sideOffset={6} className={cn(POPUP, 'max-w-80 min-w-64 p-1.5')}>
            {CRITERIA.map(criterion => (
              <DropdownMenu.CheckboxItem
                key={criterion}
                checked={same.includes(criterion)}
                className="grid cursor-pointer grid-cols-[1.25rem_3.25rem_1fr] items-center gap-2 rounded-lg px-3 py-2 outline-none data-highlighted:bg-border"
                // The menu stays open, to change more than one.
                onSelect={event => event.preventDefault()}
                onCheckedChange={() => onChange(CRITERIA.filter(other => same.includes(other) !== (other === criterion)))}
              >
                <DropdownMenu.ItemIndicator className="text-primary">✓</DropdownMenu.ItemIndicator>
                <span className="col-start-2 text-base text-muted-foreground first-letter:uppercase">{criterion}</span>
                {' '}
                <span className={cn(same.includes(criterion) && 'font-semibold text-primary')}>{match[criterion]}</span>
              </DropdownMenu.CheckboxItem>
            ))}
            {!chosen && leftOut.length > 0 && (
              <p className="mt-1.5 border-t border-border px-3 pt-2.5 pb-1.5 text-base/snug text-muted-foreground">
                {`Only ${formatCount(alike, 'match is', 'matches are')} the same in everything, so ${formatList(leftOut)} can differ.`}
              </p>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </>
  )
}

/** The values furthest from the average, in words. */
export function StoodOut({ match, others }: { match: Match, others: Match[] }) {
  const { better, worse } = highlights(match, others)
  return (
    <Card className="sm:p-8">
      <h2 className="mb-5 font-display text-[26px]/[1.1] font-bold">What stood out</h2>
      <div className="grid gap-x-14 gap-y-6 sm:grid-cols-2">
        <Side title="Better than usual" tone="better" found={better} />
        <Side title="Worse than usual" tone="worse" found={worse} />
      </div>
    </Card>
  )
}

function Side({ title, tone, found }: { title: string, tone: keyof typeof TONES, found: Highlight[] }) {
  const { worded } = usePlayer()
  return (
    <section aria-label={title}>
      <h3 className={cn('mb-2.5 font-display text-[22px]/tight font-bold', TONES[tone])}>{title}</h3>
      {found.length
        ? (
            <ul className="divide-y divide-border border-t border-border">
              {found.map(({ id, value, usual, side, beyond, matches }) => {
                const field = fieldOf(id)
                return (
                  <li key={id} className="grid grid-cols-[7.75rem_1fr] items-center gap-4 py-4">
                    <span className="font-display text-[44px]/none font-bold max-sm:text-[38px]/none">{formatValue(field, value)}</span>
                    <div>
                      <p className="font-medium">{figureNameOf(id)}</p>
                      <p className="text-base/snug text-muted-foreground">{`${side === 'higher' ? 'Higher' : 'Lower'} than in ${beyond} of ${matches}, average ${formatAverage(field, usual)}`}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )
        : <p className="border-t border-border py-4 text-base text-muted-foreground">{worded('Nothing far from your average.')}</p>}
    </section>
  )
}
