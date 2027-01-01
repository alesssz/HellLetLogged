'use client'

import type { Match } from '@hell-let-logged/shared'
import { useRef, useState } from 'react'
import { Analysis } from '@/components/analysis'
import { EveryFigure } from '@/components/every-figure'
import { Figures } from '@/components/figures'
import { GroupTable } from '@/components/group-table'
import { MonthChart } from '@/components/month-chart'
import { wonOf } from '@/components/won-bar'
import { daysOf, formatUsual } from '@/lib/analysis'
import { formatCount, formatDate, formatNumber, formatPeriod } from '@/lib/format'

export default function OverviewPage() {
  return <Analysis title="Overview">{matches => <Overview matches={matches} />}</Analysis>
}

function Overview({ matches }: { matches: Match[] }) {
  const top = useRef<HTMLDivElement>(null)
  const [chosen, setChosen] = useState('')
  const inPeriod = matches.filter(({ date }) => date.startsWith(chosen))
  // The filters can leave nothing of the period chosen before.
  const [period, shown] = inPeriod.length ? [chosen, inPeriod] : ['', matches]

  function choose(other: string) {
    setChosen(other === period ? '' : other)
    top.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  return (
    <>
      <div ref={top} className="scroll-mt-24">
        <Figures
          figures={[
            { name: 'Won', figure: formatUsual(shown, 'won') },
            { name: 'K/D', figure: formatUsual(shown, 'killDeath') },
            { name: 'Kills a match', figure: formatUsual(shown, 'infantryKills') },
            { name: 'Deaths a match', figure: formatUsual(shown, 'deaths') },
            { name: 'Score a match', figure: formatUsual(shown, 'totalScore') },
          ]}
        >
          <p role="status">
            {period && <span className="font-semibold text-primary">{`${formatPeriod(period)}: `}</span>}
            {summaryOf(shown, !period)}
          </p>
          {period && <button type="button" className="shrink-0 cursor-pointer text-primary underline" onClick={() => setChosen('')}>Back to all</button>}
        </Figures>
      </div>
      <MonthChart matches={matches} period={period} onChoose={choose} />
      <GroupTable matches={matches} chosen={shown} period={period} onChoose={choose} />
      <EveryFigure matches={shown} />
    </>
  )
}

function summaryOf(matches: Match[], dated: boolean): string {
  const won = wonOf(matches)
  const days = daysOf(matches)
  const dates = matches.map(({ date }) => date).toSorted()
  return `${formatCount(matches.length, 'match', 'matches')}, ${formatNumber(won)} won and ${formatNumber(matches.length - won)} lost, on ${formatCount(days, 'day')}`
    + `${dated && days > 1 ? ` from ${formatDate(dates[0] ?? '')} to ${formatDate(dates.at(-1) ?? '')}` : ''}: ${(matches.length / days).toFixed(1)} a day played.`
}
