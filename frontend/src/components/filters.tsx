'use client'

import { KINDS, kindOf, placeOf, timeOf, type MatchSummary } from '@hell-let-logged/shared'
import { Accordion } from 'radix-ui'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { choicesFor, plain, RECENT_PERIODS, type Filter, type Query } from '@/lib/matches'
import { cn } from '@/lib/utils'
import { Landscape } from './landscape'
import { useSession } from './session'
import { PANEL_LINE, PANEL_NAME } from './side-panel'
import { Input } from './ui/input'

type Choice = [value: string, count: number]

const SECTIONS: { title: string, filters: Filter[] }[] = [
  { title: 'Period', filters: ['period'] },
  { title: 'Map', filters: ['map', 'time'] },
  { title: 'Role', filters: ['role'] },
  { title: 'Party', filters: ['party'] },
  { title: 'Type', filters: ['type'] },
  { title: 'Server', filters: ['server'] },
]

export const CHIP = 'cursor-pointer rounded-full border border-border bg-background px-3 py-1.5 text-base/tight hover:border-input disabled:cursor-default disabled:opacity-40 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground'
const LINK = 'cursor-pointer text-base text-muted-foreground underline decoration-input underline-offset-4 hover:text-foreground'

/** One section open at a time, each closed one saying what is chosen in it. */
export function Filters({ matches, query, onChange }: {
  matches: MatchSummary[]
  query: Query
  onChange: (filter: Filter, choices: string[]) => void
}) {
  const [open, setOpen] = useState('')
  const [server, setServer] = useState('')
  const { lists } = useSession()
  const { filters } = query

  const choices = (filter: Filter) => choicesFor(filter, matches, query)
  const toggle = (filter: Filter, value: string) =>
    onChange(filter, filters[filter].includes(value) ? filters[filter].filter(other => other !== value) : [...filters[filter], value])
  /** What every button that picks a value shares: one without matches can only be taken away. */
  const picks = (filter: Filter, [value, count]: Choice): ComponentProps<'button'> => {
    const chosen = filters[filter].includes(value)
    return { 'type': 'button', 'aria-pressed': chosen, 'disabled': !count && !chosen, 'onClick': () => toggle(filter, value) }
  }

  const chips = (filter: Filter, found: Choice[]) => found.map(choice => (
    <button key={choice[0]} className={CHIP} {...picks(filter, choice)}>
      {choice[0]}
      {' '}
      <span className="text-sm opacity-75">{choice[1]}</span>
    </button>
  ))
  const rows = (filter: Filter, found: Choice[]) => {
    const most = Math.max(1, ...found.map(([, count]) => count))
    return found.map(choice => <Row key={choice[0]} choice={choice} share={choice[1] / most} {...picks(filter, choice)} />)
  }

  const contents: Record<string, () => ReactNode> = {
    Period: () => {
      const periods = choices('period')
      const years = periods.filter(([value]) => !RECENT_PERIODS.includes(value)).toSorted(([a], [b]) => a.localeCompare(b))
      const most = Math.max(1, ...years.map(([, count]) => count))
      return (
        <>
          <div className="flex items-end gap-1.5">
            {years.map(([year, count]) => (
              <button key={year} className="group flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-lg text-base text-muted-foreground disabled:cursor-default disabled:opacity-40 aria-pressed:font-semibold aria-pressed:text-primary" {...picks('period', [year, count])}>
                <span className="text-sm">{count}</span>
                <span className="w-full max-w-10 rounded-t bg-input group-enabled:group-hover:bg-muted-foreground group-aria-pressed:bg-primary!" style={{ height: `${Math.max(0.2, 4 * count / most)}rem` }} />
                {year}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">{chips('period', RECENT_PERIODS.map(name => periods.find(([value]) => value === name) ?? [name, 0]))}</div>
        </>
      )
    },
    Map: () => (
      <>
        <div className="flex flex-wrap gap-1.5">{chips('time', choices('time'))}</div>
        <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-2.5">
          {choices('map').map(([place, count]) => {
            const maps = lists.map.map(({ name }) => name).filter(name => placeOf(name) === place)
            return (
              <button key={place} title={place} className="group min-w-0 cursor-pointer text-left text-sm/tight disabled:cursor-default disabled:opacity-40" {...picks('map', [place, count])}>
                <Landscape map={maps.find(name => timeOf(name) === 'Day') ?? maps[0] ?? place} loading="lazy" className="mb-1 h-14 w-full rounded-lg outline-primary group-enabled:group-hover:brightness-115 group-aria-pressed:outline-3" />
                <span className="block truncate group-aria-pressed:font-semibold group-aria-pressed:text-primary">{place}</span>
                <span className="text-muted-foreground">{count}</span>
              </button>
            )
          })}
        </div>
      </>
    ),
    Role: () => {
      const roles = choices('role')
      return KINDS.role.map((category) => {
        const found = roles.filter(([role]) => kindOf(lists.role, role) === category)
        const names = found.map(([role]) => role)
        const others = filters.role.filter(role => !names.includes(role))
        const all = names.every(role => filters.role.includes(role))
        return found.length > 0 && (
          <section key={category} aria-label={category} className="not-first:mt-3">
            <div className="flex gap-3 px-2 pb-1 text-base text-muted-foreground">
              <h4>{category}</h4>
              {found.length > 1 && <button type="button" className={LINK} onClick={() => onChange('role', all ? others : [...others, ...names])}>{all ? 'None' : 'All'}</button>}
            </div>
            {rows('role', found)}
          </section>
        )
      })
    },
    Party: () => rows('party', choices('party')),
    Type: () => rows('type', choices('type')),
    Server: () => {
      const found = choices('server').filter(([name]) => plain(name).includes(plain(server)))
      return (
        <>
          <Input type="search" aria-label="Find a server" placeholder="Find a server" value={server} className="mb-2" onChange={event => setServer(event.target.value)} />
          {found.length ? rows('server', found) : <p className="px-2 text-muted-foreground">No server with that name.</p>}
        </>
      )
    },
  }

  return (
    <Accordion.Root type="single" collapsible value={open} onValueChange={setOpen} className="flex min-h-0 flex-col divide-y divide-border">
      {SECTIONS.map(({ title, filters: names }) => {
        const [first, ...others] = names.flatMap(name => filters[name])
        return (
          <Accordion.Item key={title} value={title} className="flex shrink-0 flex-col data-[state=open]:min-h-40 data-[state=open]:shrink">
            <div className="flex shrink-0 items-center">
              <Accordion.Header className="min-w-0 flex-1">
                <Accordion.Trigger className={cn(PANEL_LINE, 'w-full')}>
                  <span className={PANEL_NAME}>{title}</span>
                  <span className={cn('ml-auto truncate text-base', first ? 'font-semibold text-primary' : 'text-muted-foreground')}>
                    {first ? `${first}${others.length ? ` +${others.length}` : ''}` : 'Any'}
                  </span>
                  <img src="/chevron.svg" alt="" className="size-5 shrink-0 group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              {first && (
                <button
                  type="button"
                  aria-label={`Clear ${title.toLowerCase()}`}
                  className="size-9 shrink-0 cursor-pointer rounded-full text-2xl/none text-primary hover:bg-raised"
                  onClick={() => names.forEach(name => onChange(name, []))}
                >
                  ×
                </button>
              )}
            </div>
            <Accordion.Content className="min-h-0 overflow-y-auto px-1.5 pt-1 pb-4 [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]">
              {contents[title]?.()}
            </Accordion.Content>
          </Accordion.Item>
        )
      })}
    </Accordion.Root>
  )
}

/** A choice with its matches, and a line that compares them with the others'. */
function Row({ choice: [value, count], share, ...props }: ComponentProps<'button'> & { choice: Choice, share: number }) {
  return (
    <button className="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 pt-1.5 pb-2 text-left enabled:hover:bg-raised disabled:cursor-default disabled:opacity-40" {...props}>
      <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-md border-2 border-input text-sm/none font-bold text-transparent group-aria-pressed:border-primary group-aria-pressed:bg-primary group-aria-pressed:text-primary-foreground">✓</span>
      <span className="min-w-0 flex-1">
        <span className="flex justify-between gap-3 text-[17px]/snug">
          <span className="truncate group-aria-pressed:font-semibold">{value}</span>
          <span className="text-base text-muted-foreground">{count}</span>
        </span>
        <span aria-hidden className="mt-0.5 block h-[3px] rounded-full bg-border">
          <span className="block h-full rounded-full bg-input group-aria-pressed:bg-primary" style={{ width: `${100 * share}%` }} />
        </span>
      </span>
    </button>
  )
}
