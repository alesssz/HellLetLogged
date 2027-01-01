'use client'

import { kindOf, placeOf, timeOf, type Match } from '@hell-let-logged/shared'
import { Accordion } from 'radix-ui'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { FIGURES, formatFigure, formatUsual, groupsOf, ranked, type FigureName, type MatchGroup } from '@/lib/analysis'
import { ENOUGH } from '@/lib/comparison'
import { formatCount } from '@/lib/format'
import { filterMatches, type Filters } from '@/lib/matches'
import { cn } from '@/lib/utils'
import { changeView, PAGE, useView } from '@/lib/views'
import { Analysis } from './analysis'
import { CHIP } from './filters'
import { useHistory } from './history'
import { Landscape } from './landscape'
import { ROW, Rows, RowText } from './rows'
import { LINE, Lines } from './sections'
import { useSession } from './session'
import { Select } from './ui/select'
import { WonBar, wonOf } from './won-bar'

const FIGURE_NAMES = Object.keys(FIGURES) as FigureName[]
/** Always on a row: the others come in place of the kills. */
const ON_EVERY_ROW: FigureName[] = ['Matches', 'Won', 'K/D']
const DETAILS = FIGURE_NAMES.filter(name => name !== 'Matches' && name !== 'Won')

/** The roles, or the maps, in order of any figure. Each opens on its details. */
export function Ranking({ of }: { of: 'role' | 'map' }) {
  return (
    <Analysis title={of === 'map' ? 'Maps' : 'Roles'}>
      {(matches, filters) => <Groups {...{ of, matches, filters }} />}
    </Analysis>
  )
}

function Groups({ of, matches, filters }: Pick<Ranked, 'of' | 'filters'> & { matches: Match[] }) {
  const history = useHistory()
  const [{ figure, lowestFirst, byTime }, change] = useView('analyses')
  const maps = of === 'map'
  const groups = groupsOf(matches, maps ? ({ map }) => byTime ? map : placeOf(map) : ({ role }) => role)
  const { enough, few } = ranked(groups, figure, lowestFirst)
  // Chosen on this page, they would leave nothing to compare with.
  const all = filterMatches(history, filters, maps ? ['map', 'time'] : ['role'])
  const rows = (found: MatchGroup[]) => found.length > 0 && <Rows>{found.map(group => <Row key={group[0]} {...{ group, of, figure, filters, all }} />)}</Rows>
  const direction = lowestFirst ? 'Lowest first' : 'Highest first'

  return (
    <>
      <div className="-my-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-muted-foreground">
        <p role="status">{formatCount(groups.length, of)}</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {maps && (
            <div className="flex gap-1.5 text-foreground">
              {[false, true].map(apart => <button key={String(apart)} type="button" aria-pressed={apart === byTime} className={CHIP} onClick={() => change({ byTime: apart })}>{apart ? 'Each time of day' : 'Places'}</button>)}
            </div>
          )}
          <div className="flex items-center">
            <span aria-hidden>Order by</span>
            <Select quiet id="figure" label="Order by" className="mr-0 text-foreground" options={FIGURE_NAMES} value={figure} onChoose={name => change({ figure: name as FigureName, lowestFirst: false })} />
            <button type="button" aria-label={direction} title={direction} className="size-10 cursor-pointer rounded-[10px] text-xl/none text-foreground hover:bg-raised" onClick={() => change({ lowestFirst: !lowestFirst })}>
              {lowestFirst ? '↑' : '↓'}
            </button>
          </div>
        </div>
      </div>
      <Accordion.Root type="single" collapsible className="flex flex-col gap-5.5">
        {rows(enough)}
        {few.length > 0 && (
          <section>
            <h2 className="mb-2.5 ml-1 font-medium text-muted-foreground">{`Fewer than ${ENOUGH} matches`}</h2>
            {rows(few)}
          </section>
        )}
      </Accordion.Root>
    </>
  )
}

interface Ranked {
  group: MatchGroup
  of: 'role' | 'map'
  /** What the rows are in order of. */
  figure: FigureName
  filters: Filters
  /** Of every role, or map. */
  all: Match[]
}

function Row({ group: [name, matches], of, figure, filters, all }: Ranked) {
  const { lists } = useSession()
  const maps = of === 'map'
  const won = wonOf(matches)
  const share = `${formatUsual(matches, 'won')} won`
  const last = ON_EVERY_ROW.includes(figure) ? 'Kills' : figure
  return (
    <Accordion.Item value={name} asChild>
      <li>
        <Accordion.Header>
          <Accordion.Trigger className={cn(ROW, 'group w-full cursor-pointer text-left -outline-offset-2 hover:bg-raised', !maps && 'pl-5')}>
            {maps && <Landscape map={name} loading="lazy" className="size-14 rounded-[10px] sm:size-15" />}
            <RowText title={name}>
              {formatCount(matches.length, 'match', 'matches')}
              <span className={cn('sm:hidden', figure === 'Won' && 'text-primary')}>{`, ${share}`}</span>
              {!maps && <span className="max-sm:hidden">{`, ${kindOf(lists.role, name)}`}</span>}
            </RowText>
            <span className="w-42 text-base max-sm:hidden">
              <span className="mb-1 flex justify-between">
                <span className={cn(figure === 'Won' && 'text-primary')}>{share}</span>
                <span className="text-muted-foreground">{`${won}–${matches.length - won}`}</span>
              </span>
              <WonBar matches={matches} />
            </span>
            {(['K/D', last] as const).map((shown, index) => (
              <span key={shown} className={cn('w-22 shrink-0 text-right font-display text-[27px]/none font-bold', figure === shown && 'text-primary', (index === 0) === (figure === last) && 'max-sm:hidden')}>
                {formatFigure(matches, shown)}
                <span className={cn('block font-sans text-sm font-normal text-balance', figure !== shown && 'text-muted-foreground')}>{shown}</span>
              </span>
            ))}
            <img src="/chevron.svg" alt="" className="size-5 shrink-0 group-data-[state=open]:rotate-180" />
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content className="bg-background/35 px-4 pt-4 pb-6 sm:px-5">
          {maps
            ? (
                <div className="grid items-start gap-x-10 gap-y-5 sm:grid-cols-[18.75rem_1fr]">
                  <div>
                    <Landscape map={name} className="aspect-4/3 w-full rounded-xl" />
                    <Times matches={matches} />
                    <See name={name} matches={matches} filters={{ ...filters, map: [placeOf(name)], time: name === placeOf(name) ? filters.time : [timeOf(name)] }} />
                  </div>
                  <Details {...{ matches, all, figure }} every="All maps" />
                </div>
              )
            : (
                <>
                  <Details {...{ matches, all, figure }} every="All roles" />
                  <See name={name} matches={matches} filters={{ ...filters, role: [name] }} />
                </>
              )}
        </Accordion.Content>
      </li>
    </Accordion.Item>
  )
}

function Details({ matches, all, figure, every }: { matches: Match[], all: Match[], figure: FigureName, every: string }) {
  return (
    <div className="@container">
      <Lines headings={['Here', every]}>
        {DETAILS.map(name => (
          <p key={name} className={LINE}>
            <span className={name === figure ? 'text-primary' : 'text-muted-foreground'}>{name}</span>
            <span className="text-right">{formatFigure(matches, name)}</span>
            <span className="text-right text-muted-foreground">{formatFigure(all, name)}</span>
          </p>
        ))}
      </Lines>
    </div>
  )
}

/** A place at each time of day it was played at. */
function Times({ matches }: { matches: Match[] }): ReactNode {
  const times = groupsOf(matches, ({ map }) => timeOf(map))
  return times.length > 1 && (
    <ul className="mt-4 divide-y divide-border">
      {times.map(([time, played]) => (
        <li key={time} className="py-2.5">
          <p className="mb-1 flex justify-between gap-3">
            <span>
              {`${time} `}
              <span className="text-base text-muted-foreground">{formatCount(played.length, 'match', 'matches')}</span>
            </span>
            {`${formatUsual(played, 'won')} won`}
          </p>
          <WonBar matches={played} />
        </li>
      ))}
    </ul>
  )
}

function See({ name, matches, filters }: { name: string, matches: Match[], filters: Filters }) {
  return (
    <p className="mt-4.5">
      <Link href="/matches" className="text-primary underline" onClick={() => changeView('matches', { search: '', filters, shown: PAGE })}>
        {matches.length === 1 ? 'See this match' : `See these ${formatCount(matches.length, 'match', 'matches')}`}
        <span className="sr-only">{` of ${name}`}</span>
      </Link>
    </p>
  )
}
