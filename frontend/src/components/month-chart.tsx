import { Tooltip } from 'radix-ui'
import { formatUsual, monthsOf, scaleOf } from '@/lib/analysis'
import { formatCount, formatPeriod } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Match } from '@hell-let-logged/shared'
import { Card } from './ui/card'
import { wonOf } from './won-bar'

/** The matches of each month, won and lost. Choosing one is the way to its figures. */
export function MonthChart({ matches, period, onChoose }: { matches: Match[], period: string, onChoose: (month: string) => void }) {
  const months = monthsOf(matches)
  const lines = scaleOf(Math.max(...months.map(([, { length }]) => length)))
  const highest = lines.at(-1) ?? 1

  /** The year below its first month, or each month when they are few. The first year needs room before the next. */
  function labelOf(month: string, index: number) {
    if (months.length <= 12) return formatPeriod(month).slice(0, 3)
    return month.endsWith('-01') || (!index && month.slice(5) < '07') ? month.slice(0, 4) : null
  }

  return (
    <Card className="sm:p-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-display text-[26px]/[1.1] font-bold">Matches by month</h2>
        <p className="flex gap-4.5 text-base text-muted-foreground">
          <span>
            <span aria-hidden className="mr-2 inline-block size-3 rounded-xs bg-won" />
            Won
          </span>
          <span>
            <span aria-hidden className="mr-2 inline-block size-3 rounded-xs bg-lost" />
            Lost
          </span>
        </p>
      </div>
      <div className="relative ml-8.5 h-52">
        {lines.map(line => (
          <div key={line} aria-hidden className="absolute inset-x-0 border-t border-border" style={{ bottom: `${100 * line / highest}%` }}>
            <span className="absolute right-full mr-2 -translate-y-1/2 text-sm text-muted-foreground">{line}</span>
          </div>
        ))}
        <Tooltip.Provider delayDuration={0}>
          <div className="absolute inset-0 flex gap-px sm:gap-0.5">
            {months.map(([month, played], index) => {
              const won = wonOf(played)
              const label = labelOf(month, index)
              const result = `${formatCount(played.length, 'match', 'matches')}, ${won} won`
              return (
                <Tooltip.Root key={month}>
                  <Tooltip.Trigger
                    aria-label={`${formatPeriod(month)}, ${result}`}
                    aria-pressed={period !== '' && month.startsWith(period)}
                    disabled={!played.length}
                    className="group relative flex h-full max-w-12 min-w-0 flex-1 cursor-pointer flex-col justify-end gap-0.5 hover:bg-raised disabled:cursor-default"
                    onClick={() => onChoose(month)}
                  >
                    {[['bg-lost', played.length - won], ['bg-won', won]].map(([colour, count]) => Number(count) > 0 && (
                      <span key={colour} className={cn('w-full first:rounded-t-[3px]', colour, period && 'group-aria-[pressed=false]:opacity-30')} style={{ height: `${100 * Number(count) / highest}%` }} />
                    ))}
                    {label && <span className="absolute top-full left-0 mt-1.5 text-sm/none whitespace-nowrap text-muted-foreground group-aria-pressed:text-primary">{label}</span>}
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content sideOffset={6} className="z-20 rounded-xl bg-raised px-3.5 py-2.5 text-base/snug shadow-2xl shadow-black/60">
                      <p className="font-semibold">{formatPeriod(month)}</p>
                      <p>{result}</p>
                      <p>{`K/D ${formatUsual(played, 'killDeath')}`}</p>
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              )
            })}
          </div>
        </Tooltip.Provider>
      </div>
      <p className="mt-11 text-base text-muted-foreground">Choose a month to see only its figures.</p>
    </Card>
  )
}
