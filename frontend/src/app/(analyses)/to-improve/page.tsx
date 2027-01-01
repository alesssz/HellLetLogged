'use client'

import type { Match } from '@hell-let-logged/shared'
import type { ReactNode } from 'react'
import { Analysis, Controls } from '@/components/analysis'
import { TABLE } from '@/components/group-table'
import { useHistory } from '@/components/history'
import { TONES } from '@/components/match-comparison'
import { MatchesLink } from '@/components/matches-link'
import { Card } from '@/components/ui/card'
import { formatComparable } from '@/lib/analysis'
import { ENOUGH } from '@/lib/comparison'
import { formatCount, formatNumber } from '@/lib/format'
import { filterMatches, onMap, type Filters } from '@/lib/matches'
import { compareWithUsual, lowPairs, type Compared, type LowPair } from '@/lib/to-improve'
import { cn } from '@/lib/utils'

const HEAD = 'text-base text-muted-foreground *:*:font-medium'
const LOW = cn('font-semibold', TONES.worse)
const format = (ratio: number) => formatComparable('killDeath', ratio)
const played = (matches: Match[]) => formatCount(matches.length, 'match', 'matches')

export default function ToImprovePage() {
  return <Analysis title="To improve">{(matches, filters) => <ToImprove {...{ matches, filters }} />}</Analysis>
}

function ToImprove({ matches, filters }: { matches: Match[], filters: Filters }) {
  // With a map chosen there would be no others to compare it with.
  const compared = compareWithUsual(matches, filterMatches(useHistory(), filters, ['map']))
  const below = compared.filter(({ below }) => below)
  const low = lowPairs(matches)
  return (
    <>
      <Controls about={played(matches)} />
      <Card className="overflow-hidden px-0 pb-0 sm:px-0 sm:pt-8 sm:pb-0">
        <Heading title="Below your usual K/D" about={aboutOf(compared, below)}>
          {below.length > 0 && (
            <p aria-hidden className="flex items-center max-sm:hidden gap-2 text-base text-muted-foreground">
              <span className="h-2.5 w-3.5 rounded-r bg-primary" />
              K/D there
              <span className="ml-2.5 h-4 w-0.5 bg-foreground" />
              Usual
            </p>
          )}
        </Heading>
        {below.length > 0 && <Below {...{ below, filters }} />}
      </Card>
      {low.length > 0 && (
        <Card className="overflow-hidden px-0 pb-0 sm:px-0 sm:pt-8 sm:pb-0">
          <Heading title="K/D of 1 or less" about="Every one, even of a single match." />
          <Low {...{ low, filters }} />
        </Card>
      )}
    </>
  )
}

function aboutOf(compared: Compared[], below: Compared[]): string {
  if (!compared.length) return `No role has at least ${ENOUGH} matches on a map, and as many on the others to compare them with.`
  if (!below.length) return `Nothing stands out: of ${formatCount(compared.length, 'pair')} of map and role with at least ${ENOUGH} matches, none has a K/D clearly below your usual one.`
  return 'Where your K/D is clearly below the one you have in the same role on the other maps.'
}

function Heading({ title, about, children }: { title: string, about: string, children?: ReactNode }) {
  return (
    <div className="mb-3 px-4 sm:px-8">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-display text-[26px]/[1.1] font-bold">{title}</h2>
        {children}
      </div>
      <p className="text-muted-foreground">{about}</p>
    </div>
  )
}

function Below({ below, filters }: { below: Compared[], filters: Filters }) {
  const highest = Math.max(...below.map(({ usual }) => usual))
  return (
    <table className={TABLE}>
      <thead className={HEAD}>
        <tr>
          <th scope="col">Map and role</th>
          <th scope="col" className="max-sm:hidden">Matches</th>
          <td className="w-full max-sm:hidden" />
          <th scope="col">K/D</th>
          <th scope="col">Usual</th>
          <th scope="col">{`Latest ${ENOUGH}`}</th>
        </tr>
      </thead>
      <tbody>
        {below.map(({ map, role, matches, here, usual, latest }) => (
          <Row key={map + role} {...{ map, role, matches, filters }}>
            <td className="max-sm:hidden">
              <div className="relative h-2.5 rounded-r bg-background">
                <div className="h-full rounded-r bg-primary" style={{ width: `${100 * here / highest}%` }} />
                <div className="absolute -inset-y-1.25 w-0.5 -translate-x-full bg-foreground" style={{ left: `${100 * usual / highest}%` }} />
              </div>
            </td>
            <td className={LOW}>{format(here)}</td>
            <td>{format(usual)}</td>
            <td>{format(latest)}</td>
          </Row>
        ))}
      </tbody>
    </table>
  )
}

function Low({ low, filters }: { low: LowPair[], filters: Filters }) {
  return (
    <table className={TABLE}>
      <thead className={HEAD}>
        <tr>
          <th scope="col" className="w-full">Map and role</th>
          <th scope="col" className="max-sm:hidden">Matches</th>
          <th scope="col">Kills</th>
          <th scope="col">Deaths</th>
          <th scope="col">K/D</th>
        </tr>
      </thead>
      <tbody>
        {low.map(({ map, role, matches, here, kills, deaths }) => (
          <Row key={map + role} {...{ map, role, matches, filters }}>
            <td>{formatNumber(kills)}</td>
            <td>{formatNumber(deaths)}</td>
            <td className={LOW}>{format(here)}</td>
          </Row>
        ))}
      </tbody>
    </table>
  )
}

/** A pair, which leads to its matches. On a phone their number is below the map. */
function Row({ map, role, matches, filters, children }: { map: string, role: string, matches: Match[], filters: Filters, children: ReactNode }) {
  const underlined = 'underline decoration-input underline-offset-4'
  return (
    <tr className="relative border-t border-border hover:bg-raised">
      <th scope="row" className="font-normal max-sm:whitespace-normal">
        <MatchesLink filters={{ ...onMap(filters, map), role: [role] }} className="after:absolute after:inset-0">
          <span className="block font-display text-[21px]/[1.1] font-bold">{map}</span>
          {' '}
          <span className="text-base/snug text-muted-foreground">
            {role}
            <span className="sm:hidden">
              {', '}
              <span className={cn(underlined, 'whitespace-nowrap')}>{played(matches)}</span>
            </span>
          </span>
        </MatchesLink>
      </th>
      <td className="max-sm:hidden"><span className={underlined}>{formatNumber(matches.length)}</span></td>
      {children}
    </tr>
  )
}
