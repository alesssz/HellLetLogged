'use client'

import type { Match } from '@hell-let-logged/shared'
import { useRef } from 'react'
import { Analysis, Controls, Either } from '@/components/analysis'
import { useHistory } from '@/components/history'
import { TONES } from '@/components/match-comparison'
import { RoleTrends } from '@/components/role-trends'
import { SmallChart, TrendChart } from '@/components/trend-chart'
import { Card } from '@/components/ui/card'
import { monthsOf } from '@/lib/analysis'
import { formatCount } from '@/lib/format'
import { filterMatches, type Filters } from '@/lib/matches'
import { CHARTS, LATEST, latestMatches, OF_MONTHS } from '@/lib/trends'
import { useView } from '@/lib/views'

/** How many charts are there at first. */
const MAIN = 8

export default function TrendsPage() {
  return <Analysis title="Trends">{(matches, filters, onFilter) => <Trends {...{ matches, filters, onFilter }} />}</Analysis>
}

function Trends({ matches, filters, onFilter }: { matches: Match[], filters: Filters, onFilter: (filters: Filters) => void }) {
  const history = useHistory()
  const top = useRef<HTMLDivElement>(null)
  const [{ chart: chosen, byMatch, every }, change] = useView('trends')
  const groups = byMatch ? latestMatches(matches) : monthsOf(matches)
  const charts = byMatch ? CHARTS.filter(chart => !OF_MONTHS.includes(chart)) : CHARTS
  const chart = charts.includes(chosen) ? chosen : 'K/D'
  const show = () => top.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  const played = formatCount(matches.length, 'match', 'matches')

  return (
    <>
      <Controls about={!byMatch ? `${played}, ${formatCount(groups.length, 'month')}` : matches.length > LATEST ? `The latest ${LATEST} of ${played}` : played}>
        <Either names={['By month', 'Match by match']} second={byMatch} onChoose={byMatch => change({ byMatch })} />
      </Controls>
      <div ref={top} className="scroll-mt-24"><TrendChart {...{ chart, groups, byMatch }} /></div>
      <Card className="sm:p-8">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 className="font-display text-[26px]/[1.1] font-bold">Charts</h2>
          <p className="text-base text-muted-foreground">
            {'Under each, how its trend starts and ends: '}
            <span className={TONES.better}>better</span>
            {', '}
            <span className={TONES.worse}>worse</span>
            , or steady
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {charts.slice(0, every ? undefined : MAIN).map(name => (
            <SmallChart
              key={name}
              chart={name}
              groups={groups}
              chosen={name === chart}
              onChoose={() => {
                change({ chart: name })
                show()
              }}
            />
          ))}
        </div>
        <button type="button" aria-expanded={every} className="mt-5 cursor-pointer text-primary underline" onClick={() => change({ every: !every })}>{every ? 'Show fewer charts' : `Show every chart (${charts.length})`}</button>
      </Card>
      <RoleTrends
        chart={chart}
        matches={filterMatches(history, filters, ['role'])}
        chosen={filters.role}
        onChoose={(role) => {
          onFilter({ ...filters, role: filters.role.includes(role) && filters.role.length === 1 ? [] : [role] })
          show()
        }}
      />
    </>
  )
}
