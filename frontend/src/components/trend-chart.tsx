import { useState } from 'react'
import { formatTotal, labelOfMonth, type MatchGroup } from '@/lib/analysis'
import { ENOUGH } from '@/lib/comparison'
import { formatCount, formatDate, formatNumber, formatPeriod } from '@/lib/format'
import { comparableOfChart, figureOf, formatChart, linesOf, pathOf, toneOfTrend, trendOf, xOf, yOf, type ChartName, type Trend } from '@/lib/trends'
import { cn } from '@/lib/utils'
import { TABLE } from './period-table'
import { TONES } from './match-comparison'
import { Card } from './ui/card'

const LINE = 'fill-none stroke-2 [vector-effect:non-scaling-stroke]'
const SERIES = cn(LINE, 'stroke-primary [stroke-linejoin:round]')
const TREND = cn(LINE, 'stroke-foreground [stroke-dasharray:7_6]')
/** How many rows of values are listed at first. */
const ROWS = 12

interface Charted {
  chart: ChartName
  /** Months, or single matches. */
  groups: MatchGroup[]
}

function measured({ chart, groups }: Charted) {
  const figures = groups.map(([, matches]) => figureOf(matches, chart))
  const trend = trendOf(figures)
  const values = figures.map(({ value }) => value)
  const reached = [...values.filter(value => value !== null), ...trend ? [trend.from.value, trend.to.value] : []]
  return { figures, values, trend, reached, overall: figureOf(groups.flatMap(([, matches]) => matches), chart).value }
}

function Lines({ values, trend, lowest, highest }: { values: (number | null)[], trend: Trend | null, lowest: number, highest: number }) {
  const point = ({ index, value }: Trend['from']) => `${xOf(index, values.length)} ${yOf(value, lowest, highest)}`
  return (
    <>
      <path className={SERIES} d={pathOf(values, lowest, highest)} />
      {trend && <path className={TREND} d={`M${point(trend.from)}L${point(trend.to)}`} />}
    </>
  )
}

/** A chart in small, with how its trend starts and ends. */
export function SmallChart({ chart, groups, chosen, onChoose }: Charted & { chosen: boolean, onChoose: () => void }) {
  const { values, trend, reached, overall } = measured({ chart, groups })
  return (
    <button type="button" aria-pressed={chosen} className="group min-w-0 cursor-pointer rounded-xl border border-border bg-background/35 px-3.5 py-3 text-left hover:bg-raised aria-pressed:border-primary" onClick={onChoose}>
      <span className="block truncate text-base text-muted-foreground group-aria-pressed:text-primary">{chart}</span>
      <span className="font-display text-[27px]/tight font-bold">{formatChart(chart, overall)}</span>
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="my-2 block h-11.5 w-full overflow-visible *:stroke-[1.5px]">
        {reached.length > 0 && <Lines {...{ values, trend }} lowest={Math.min(...reached)} highest={Math.max(...reached)} />}
      </svg>
      <span className="block truncate text-sm text-muted-foreground">
        {!reached.length
          ? 'Not recorded'
          : !trend
              ? 'Too few for a trend'
              : trend.clear
                ? <span className={toneClass(chart, trend)}>{`${formatChart(chart, trend.from.value)} → ${formatChart(chart, trend.to.value)}`}</span>
                : 'Steady'}
      </span>
    </button>
  )
}

function toneClass(chart: ChartName, trend: Trend): string | undefined {
  const tone = toneOfTrend(chart, trend)
  return tone ? TONES[tone] : undefined
}

/** The chart chosen, with its trend in words and its values in a table. */
export function TrendChart({ chart, groups, byMatch }: Charted & { byMatch: boolean }) {
  const [pointed, setPointed] = useState<number>()
  const [open, setOpen] = useState(false)
  const { figures, values, trend, reached, overall } = measured({ chart, groups })
  const title = <h2 className="font-display text-[26px]/[1.1] font-bold">{chart}</h2>
  if (!reached.length) return (
    <Card className="sm:p-8">
      {title}
      <p className="mt-3 text-muted-foreground">Not recorded in these matches.</p>
    </Card>
  )

  const bars = chart === 'Matches'
  const lines = linesOf(chart, reached)
  const [lowest, highest] = [lines[0] ?? 0, lines.at(-1) ?? 1]
  const names = groups.map(([name]) => name)
  const first = values.findIndex(value => value !== null)
  const covered = figures.reduce((total, { matches }) => total + matches, 0)
  const few = (index: number) => !byMatch && !bars && (figures[index]?.matches ?? 0) < ENOUGH
  const nameAt = (index: number) => byMatch ? `match ${formatNumber(Number(names[index]))}` : formatPeriod(names[index] ?? '')
  const [, [match, ...others] = []] = groups[pointed ?? -1] ?? []

  return (
    <Card className="sm:p-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        {title}
        <p className="flex flex-wrap gap-x-4.5 text-base text-muted-foreground *:whitespace-nowrap">
          <span>
            <span aria-hidden className={cn('mr-2 inline-block', bars ? 'size-3 rounded-xs bg-primary' : 'h-0.5 w-5.5 bg-primary align-middle')} />
            {byMatch ? 'Each match' : 'Each month'}
          </span>
          <span>
            <span aria-hidden className="mr-2 inline-block w-5.5 border-t-2 border-dashed border-foreground align-middle" />
            Trend
          </span>
          {values.some((value, index) => value !== null && few(index)) && (
            <span>
              <span aria-hidden className="mr-2 inline-block size-2.5 rounded-full border-2 border-primary" />
              {`Fewer than ${ENOUGH} matches`}
            </span>
          )}
        </p>
      </div>
      <div className="mb-6 flex flex-wrap items-baseline gap-x-7">
        <span className="font-display text-[54px]/none font-bold">{formatChart(chart, overall)}</span>
        <p className="min-w-72 flex-1 text-[17px]/6.5 text-muted-foreground">
          {bars
            ? `in ${formatCount(groups.length, 'month')}. `
            : `${chart === 'Score from attack' ? 'of the score for attacking and defending, ' : ''}over ${formatCount(covered, 'match', 'matches')}${first > 0 && !byMatch ? `, recorded since ${nameAt(first)}` : ''}. `}
          {!trend
            ? 'Too few for a trend.'
            : !trend.clear
                ? `No clear trend: it changes more from one ${byMatch ? 'match' : 'month'} to the next.`
                : (
                    <>
                      {'The trend goes from '}
                      <span className="text-foreground">{formatChart(chart, trend.from.value)}</span>
                      {` in ${nameAt(trend.from.index)} to `}
                      <span className={toneClass(chart, trend) ?? 'text-foreground'}>{formatChart(chart, trend.to.value)}</span>
                      {` in ${nameAt(trend.to.index)}${toneOfTrend(chart, trend) ? `: ${toneOfTrend(chart, trend)}` : ''}.`}
                    </>
                  )}
        </p>
      </div>
      <div role="img" aria-label={`${chart} ${byMatch ? 'match by match' : 'by month'}`} className="relative ml-13 h-58 sm:h-80" onPointerLeave={({ pointerType }) => pointerType === 'mouse' && setPointed(undefined)}>
        {lines.map(line => (
          <div key={line} className="absolute inset-x-0 border-t border-border" style={{ top: `${yOf(line, lowest, highest)}%` }}>
            <span className="absolute right-full mr-2 -translate-y-1/2 text-sm whitespace-nowrap text-muted-foreground">{withoutZeros(formatChart(chart, line))}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex">
          {groups.map(([name], index) => {
            const value = values[index] ?? null
            const label = byMatch ? null : labelOfMonth(names, index)
            return (
              <div key={name} className="relative min-w-0 flex-1 hover:bg-raised" onPointerEnter={() => setPointed(index)}>
                {value !== null && bars && <span className="absolute inset-x-px bottom-0 rounded-t-[3px] bg-primary" style={{ top: `${yOf(value, lowest, highest)}%` }} />}
                {label && <span className="absolute top-full left-0 mt-1.5 text-sm/none whitespace-nowrap text-muted-foreground">{label}</span>}
              </div>
            )
          })}
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={cn('pointer-events-none absolute inset-0 size-full overflow-visible', bars && '*:first:hidden')}>
          <Lines {...{ values, trend, lowest, highest }} />
        </svg>
        {!bars && values.map((value, index) => value !== null && (
          <span
            key={names[index]}
            className={cn('pointer-events-none absolute size-1.5 -translate-1/2 rounded-full bg-primary sm:size-2', few(index) && 'border-2 border-primary bg-card sm:size-2.5')}
            style={{ left: `${xOf(index, values.length)}%`, top: `${yOf(value, lowest, highest)}%` }}
          />
        ))}
        {byMatch && [groups[0], groups.at(-1)].map((group, end) => group?.[1][0] && (
          <span key={end} className={cn('absolute top-full mt-1.5 text-sm/none text-muted-foreground', end ? 'right-0' : 'left-0')}>{formatDate(group[1][0].date, { month: 'short' })}</span>
        ))}
        {pointed !== undefined && groups[pointed] && (
          <div
            className="pointer-events-none absolute bottom-full z-1 mb-2 rounded-xl bg-raised px-3.5 py-2.5 text-base/snug whitespace-nowrap shadow-2xl shadow-black/60"
            style={{ left: `${xOf(pointed, groups.length)}%`, transform: `translateX(-${xOf(pointed, groups.length)}%)` }}
          >
            <p className="font-semibold first-letter:uppercase">{nameAt(pointed)}</p>
            {!bars && <p>{`${chart} ${valueOf(chart, values[pointed] ?? null, byMatch)}`}</p>}
            {byMatch && match
              ? (
                  <>
                    <p>{formatDate(match.date)}</p>
                    <p>{`${match.map}, ${match.role}`}</p>
                  </>
                )
              : <p>{formatCount(match ? others.length + 1 : 0, 'match', 'matches')}</p>}
          </div>
        )}
      </div>
      <button type="button" aria-expanded={open} className="mt-11 cursor-pointer text-primary underline" onClick={() => setOpen(!open)}>{open ? 'Hide the values' : 'See the values'}</button>
      {open && <Values key={String(byMatch)} {...{ chart, groups, byMatch }} />}
    </Card>
  )
}

const withoutZeros = (text: string) => text.replace(/\.0+(?=%|$)|(?<=\.\d+)0+(?=%|$)/, '')
/** What a single match counts is whole. */
const valueOf = (chart: ChartName, value: number | null, byMatch: boolean) => byMatch ? withoutZeros(formatChart(chart, value)) : formatChart(chart, value)

function Values({ chart, groups, byMatch }: Charted & { byMatch: boolean }) {
  const [all, setAll] = useState(false)
  const id = comparableOfChart(chart)
  const rows = groups.filter(([, matches]) => matches.length).toReversed()
  const totals = !byMatch && id && formatTotal([], id) !== null
  return (
    <div className="mt-4 -mb-5 border-t border-border max-sm:-mx-4 sm:-mx-8 sm:-mb-8">
      <table className={TABLE}>
        <thead className="text-base text-muted-foreground *:*:font-medium">
          <tr>
            <th scope="col">{byMatch ? 'Match' : 'Month'}</th>
            {byMatch && <th scope="col" className="max-sm:hidden">Map</th>}
            {byMatch ? <th scope="col">Role</th> : <th scope="col">Matches</th>}
            {totals && <th scope="col">Total</th>}
            {id && <th scope="col">{totals ? 'A match' : chart}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, all ? undefined : ROWS).map(([name, matches]) => (
            <tr key={name} className="border-t border-border">
              <th scope="row" className="font-medium">{byMatch ? formatNumber(Number(name)) : formatPeriod(name)}</th>
              {byMatch && <td className="max-sm:hidden">{matches[0]?.map}</td>}
              <td>{byMatch ? matches[0]?.role : matches.length}</td>
              {totals && <td>{formatTotal(matches, id)}</td>}
              {id && <td>{valueOf(chart, figureOf(matches, chart).value, byMatch)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!all && rows.length > ROWS && <button type="button" className="cursor-pointer px-4 py-4 text-primary underline sm:px-8" onClick={() => setAll(true)}>{byMatch ? 'Show every match' : 'Show every month'}</button>}
    </div>
  )
}
