'use client'

import type { Match } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { Analysis } from '@/components/analysis'
import { EveryFigure } from '@/components/every-figure'
import { Figures } from '@/components/figures'
import { PeriodTable } from '@/components/period-table'
import { useCompared, useHistory } from '@/components/history'
import { MonthChart } from '@/components/month-chart'
import { ProgressCard } from '@/components/progress'
import { Card } from '@/components/ui/card'
import { wonOf } from '@/components/won-bar'
import { daysOf, formatUsual } from '@/lib/analysis'
import { formatCount, formatDate, formatNumber, formatPeriod } from '@/lib/format'
import type { Filters } from '@/lib/matches'
import { usePlayer } from '@/lib/player'

export default function OverviewPage() {
  return <Analysis title="Overview">{(matches, filters) => <Overview {...{ matches, filters }} />}</Analysis>
}

function Overview({ matches, filters }: { matches: Match[], filters: Filters }) {
  const history = useHistory()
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
      {!period && <BelowUsual {...{ matches, filters }} />}
      <MonthChart matches={matches} period={period} onChoose={choose} />
      <PeriodTable matches={matches} period={period} onChoose={choose} />
      <ProgressCard matches={history} hidden={shown.length < history.length} />
      <EveryFigure matches={shown} />
    </>
  )
}

/** Leads to the pairs to improve, if there are any. */
function BelowUsual({ matches, filters }: { matches: Match[], filters: Filters }) {
  const { at, worded } = usePlayer()
  const { length } = useCompared(matches, filters).filter(({ below }) => below)
  return length > 0 && (
    <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-muted-foreground sm:px-8">
      <p>{`${formatCount(length, 'pair')} of map and role ${length === 1 ? 'is' : 'are'} clearly below ${worded('your')} usual K/D.`}</p>
      <Link href={at('/breakdown/map-and-role')} className="text-primary underline">See what to improve</Link>
    </Card>
  )
}

function summaryOf(matches: Match[], dated: boolean): string {
  const won = wonOf(matches)
  const days = daysOf(matches)
  const dates = matches.map(({ date }) => date).toSorted()
  return `${formatCount(matches.length, 'match', 'matches')}, ${formatNumber(won)} won and ${formatNumber(matches.length - won)} lost, on ${formatCount(days, 'day')}`
    + `${dated && days > 1 ? ` from ${formatDate(dates[0] ?? '')} to ${formatDate(dates.at(-1) ?? '')}` : ''}: ${(matches.length / days).toFixed(1)} a day played.`
}
