import type { Match } from '@hell-let-logged/shared'
import { GROUPINGS, groupsOf } from '@/lib/analysis'
import { ENOUGH, toneOf } from '@/lib/comparison'
import { formatNumber, formatPeriod } from '@/lib/format'
import { comparableOfChart, figureOf, formatChart, latestOf, type ChartName } from '@/lib/trends'
import { cn } from '@/lib/utils'
import { TABLE } from './period-table'
import { TONES } from './match-comparison'
import { Card } from './ui/card'

/** The latest matches of each role beside those before. A month can have too few to say anything. */
export function RoleTrends({ chart, matches, chosen, onChoose }: { chart: ChartName, matches: Match[], chosen: string[], onChoose: (role: string) => void }) {
  const id = comparableOfChart(chart)
  return id && (
    <Card className="overflow-hidden px-0 pb-0 sm:px-0 sm:pt-8 sm:pb-0">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 sm:px-8">
        <h2 className="font-display text-[26px]/[1.1] font-bold">{`${chart}, role by role`}</h2>
        <p className="text-base text-muted-foreground">{`The latest ${ENOUGH} matches of each, beside all those before`}</p>
      </div>
      <table className={TABLE}>
        <thead className="text-base text-muted-foreground *:*:font-medium">
          <tr>
            <th scope="col">Role</th>
            <th scope="col" className="max-sm:hidden">Matches</th>
            <th scope="col" className="max-sm:hidden">{`Latest ${ENOUGH} since`}</th>
            <th scope="col">Latest</th>
            <th scope="col">Before</th>
            <th scope="col">Change</th>
          </tr>
        </thead>
        <tbody>
          {groupsOf(matches, GROUPINGS.Role).map(([role, played]) => {
            const { latest, before } = latestOf(played)
            const [now, past] = [latest, before].map(some => figureOf(some, chart).value)
            const change = now == null || past == null || formatChart(chart, now) === formatChart(chart, past) ? null : now - past
            const tone = change && toneOf(id, change > 0 ? 'higher' : 'lower')
            return (
              <tr key={role} className="relative border-t border-border hover:bg-raised">
                <th scope="row" className="font-display text-[21px]/[1.1] font-bold whitespace-normal">
                  <button type="button" aria-pressed={chosen.includes(role)} className="cursor-pointer text-left after:absolute after:inset-0 aria-pressed:text-primary" onClick={() => onChoose(role)}>{role}</button>
                </th>
                <td className="max-sm:hidden">{formatNumber(played.length)}</td>
                <td className="max-sm:hidden">{formatPeriod(latest[0]?.date.slice(0, 7) ?? '')}</td>
                <td>{formatChart(chart, now ?? null)}</td>
                <td>{formatChart(chart, past ?? null)}</td>
                <td className={cn(tone && TONES[tone])}>{change === null ? '–' : `${change > 0 ? '↑' : '↓'} ${formatChart(chart, Math.abs(change))}`}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}
