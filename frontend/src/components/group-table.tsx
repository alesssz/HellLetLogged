import type { Match } from '@hell-let-logged/shared'
import { useState } from 'react'
import { formatFigure, GROUPINGS, groupsOf, type Grouping } from '@/lib/analysis'
import { formatNumber, formatPeriod } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CHIP } from './filters'
import { Card } from './ui/card'
import { WonBar } from './won-bar'

/** From one side of a card to the other, with names on the left and figures on the right. */
export const TABLE = 'w-full text-right whitespace-nowrap [&_td]:px-2 [&_td]:py-2.5 [&_th]:px-2 [&_th]:py-2.5 sm:[&_td]:px-3 sm:[&_th]:px-3 [&_tr>*:first-child]:pl-4 [&_tr>*:first-child]:text-left sm:[&_tr>*:first-child]:pl-8 [&_tr>*:last-child]:pr-4 sm:[&_tr>*:last-child]:pr-8'

const COLUMNS = ['Won', 'K/D', 'Kills', 'Deaths', 'Accuracy', 'Score'] as const
/** The last ones do not fit a phone. */
const onPhone = (column: typeof COLUMNS[number]) => COLUMNS.indexOf(column) < 3 ? '' : 'max-sm:hidden'
/** How many months are listed at first. */
const MONTHS = 12

/** The matches split by what the player chooses. A year or a month can be chosen in turn, for its figures. */
export function GroupTable({ matches, chosen, period, onChoose }: {
  matches: Match[]
  /** Those of the period, if any. */
  chosen: Match[]
  period: string
  onChoose: (period: string) => void
}) {
  const [by, setBy] = useState<Grouping>('Party')
  const [all, setAll] = useState(false)
  const periods = by === 'Year' || by === 'Month'
  const split = periods ? matches : chosen
  const groups = groupsOf(split, GROUPINGS[by])
  const most = groups[0]?.[1].length ?? 1
  const listed = periods ? groups.toSorted(([a], [b]) => b.localeCompare(a)) : groups
  const shown = by === 'Month' && !all ? listed.filter(([name], index) => index < MONTHS || name === period) : listed

  const figures = (group: Match[]) => COLUMNS.map(column => <td key={column} className={onPhone(column)}>{formatFigure(group, column)}</td>)

  return (
    <Card className="overflow-hidden px-0 pb-0 sm:px-0 sm:pt-8 sm:pb-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
        <h2 id="split" className="font-display text-[26px]/[1.1] font-bold">Matches by</h2>
        <div role="group" aria-labelledby="split" className="flex flex-wrap gap-1.5">
          {(Object.keys(GROUPINGS) as Grouping[]).map(name => <button key={name} type="button" aria-pressed={name === by} className={CHIP} onClick={() => setBy(name)}>{name}</button>)}
        </div>
      </div>
      <table className={TABLE}>
        <thead className="text-base text-muted-foreground *:*:font-medium">
          <tr>
            <th scope="col">{periods || !period ? <span className="sr-only">{by}</span> : <span className="text-primary">{formatPeriod(period)}</span>}</th>
            <th scope="col">Matches</th>
            <td className="w-full max-sm:hidden" />
            {COLUMNS.map(column => <th key={column} scope="col" className={onPhone(column)}>{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {shown.map(([name, group]) => (
            <tr key={name} className={cn('border-t border-border', periods && 'relative hover:bg-raised')}>
              <th scope="row" className="font-display text-[21px]/[1.1] font-bold">
                {periods
                  ? (
                      <button type="button" aria-pressed={name === period} className="cursor-pointer after:absolute after:inset-0 aria-pressed:text-primary" onClick={() => onChoose(name)}>
                        {formatPeriod(name)}
                      </button>
                    )
                  : name}
              </th>
              <td>{formatNumber(group.length)}</td>
              <td className="max-sm:hidden"><WonBar matches={group} width={group.length / most} className="h-3" /></td>
              {figures(group)}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-input font-semibold">
            <th scope="row">Total</th>
            <td>{formatNumber(split.length)}</td>
            <td className="max-sm:hidden" />
            {figures(split)}
          </tr>
        </tfoot>
      </table>
      {shown.length < listed.length && <button type="button" className="cursor-pointer px-4 py-4 text-primary underline sm:px-8" onClick={() => setAll(true)}>Show every month</button>}
    </Card>
  )
}
