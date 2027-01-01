'use client'

import { fromTable, killDeathRatio, type Comparable, type Match, type MatchSummary, type MatchTable } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { use, useEffect, useState, type ReactNode } from 'react'
import { Loading } from '@/components/access-pages'
import { Cover } from '@/components/cover'
import { Landscape } from '@/components/landscape'
import { ComparedWith, StoodOut, Unusual } from '@/components/match-comparison'
import { MatchEditor } from '@/components/match-editor'
import { Outcome } from '@/components/match-row'
import { MatchSections } from '@/components/match-sections'
import { Message } from '@/components/message'
import { PageBar } from '@/components/page-bar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Unsaved } from '@/components/unsaved'
import { api } from '@/lib/auth'
import { compare, FEW, fieldOf, similarTo, usualCriteria, type Criterion } from '@/lib/comparison'
import { completed, valuesOf, type Field, type Values } from '@/lib/draft'
import { formatAverage, formatDate, formatInput, formatValue } from '@/lib/format'
import { messageOf } from '@/lib/utils'

export default function MatchPage({ params }: PageProps<'/matches/[match]'>) {
  const { match: number } = use(params)
  const [match, setMatch] = useState<Match>()
  const [numbers, setNumbers] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<History>({})

  useEffect(() => {
    Promise.all([api<Match>('GET', `/matches/${number}`), api<MatchSummary[]>('GET', '/matches')]).then(([match, matches]) => {
      setMatch(match)
      setNumbers(matches.map(({ match }) => match))
    }, (error: unknown) => setError(messageOf(error)))
  }, [number])

  // Far larger than the match, which does not wait for it.
  useEffect(() => {
    api<MatchTable>('GET', '/matches/all').then(table => setHistory({ matches: fromTable(table) }), (error: unknown) => setHistory({ error: messageOf(error) }))
  }, [])

  if (match && !error) return <MatchDetail key={match.match} {...{ match, numbers, history }} onChange={setMatch} />
  return (
    <>
      <PageBar />
      {error ? <Message error={error} /> : <Loading />}
    </>
  )
}

/** Every match of the player, once loaded. */
interface History {
  matches?: Match[]
  error?: string
}

function MatchDetail({ match, numbers, history, onChange }: { match: Match, numbers: number[], history: History, onChange: (match: Match) => void }) {
  const router = useRouter()
  const [chosen, setChosen] = useState<Criterion[]>()
  const same = chosen ?? usualCriteria(match, history.matches ?? [])
  const others = history.matches && similarTo(match, history.matches, same)
  const [editing, setEditing] = useState<{ start: Field, typed: Partial<Values> } | null>(null)
  const [saved, setSaved] = useState(false)
  const path = `/matches/${match.match}`
  const recorded = valuesOf(match)
  const values = editing ? completed({ ...recorded, ...editing.typed }, recorded) : recorded
  const changed = Object.entries(editing?.typed ?? {}).some(([field, text]) => text !== recorded[field as Field])
  const edit = (start: Field) => setEditing({ start, typed: {} })

  async function save(changed: Match, confirmed: boolean) {
    await api('PUT', `${path}${confirmed ? '?confirmed=true' : ''}`, changed)
    if (changed.match !== match.match) return router.replace(`/matches/${changed.match}`)
    onChange(changed)
    setEditing(null)
    setSaved(true)
    scrollTo({ top: 0 })
  }

  async function remove() {
    await api('DELETE', path)
    router.push('/matches')
  }

  return (
    <div>
      <PageBar>
        {!editing && (
          <>
            <Neighbour name="Match before" arrow="←" match={numbers[numbers.indexOf(match.match) + 1]} />
            <Neighbour name="Match after" arrow="→" match={numbers[numbers.indexOf(match.match) - 1]} />
            <Button variant="secondary" onClick={() => edit('match')}>Edit</Button>
          </>
        )}
      </PageBar>
      {changed && <Unsaved picture={<Landscape map={values.map} />} text={`The changes to match ${match.match} are not saved yet.`} />}
      <MatchCover values={values} />
      <div className="mx-auto flex w-full max-w-(--page) flex-col gap-7.5 px-4 pt-5 pb-10 sm:gap-10 sm:px-7 sm:pt-7 sm:pb-16">
        {!editing && <Message success={saved ? 'Saved' : null} />}
        <Figures values={values} match={editing ? undefined : match} others={others}>
          {history.matches && others
            ? <ComparedWith {...{ match, others, same }} matches={history.matches} chosen={chosen !== undefined} onChange={setChosen} />
            : <p>{history.error ? `No comparison with your other matches. ${history.error}` : 'Comparing with your other matches…'}</p>}
        </Figures>
        {editing
          ? (
              <MatchEditor
                recorded={recorded}
                values={values}
                start={editing.start}
                onEdit={(field, text) => setEditing({ ...editing, typed: { ...editing.typed, [field]: text } })}
                onSave={save}
                onCancel={() => setEditing(null)}
                onDelete={remove}
              />
            )
          : (
              <>
                {others && others.length >= FEW && <StoodOut match={match} others={others} />}
                <MatchSections {...{ match, values, others }} onChoose={edit} />
              </>
            )}
      </div>
    </div>
  )
}

function MatchCover({ values: { match, date, map, role, type, party, result } }: { values: Values }) {
  return (
    <Cover picture={<Landscape map={map} />} className="min-h-70 sm:min-h-82">
      <div>
        <p>{`Match ${match}${date && `, ${formatDate(date, { weekday: 'long' })}`}`}</p>
        <h1>{map}</h1>
        <p className="mt-1.5">{[role, type, party].join(', ')}</p>
      </div>
      {/^\d-\d$/.test(result) && <Outcome large result={result} />}
    </Cover>
  )
}

/** What matters most of a match. */
function Figures({ values, match, others, children }: {
  values: Values
  /** Unless it is being edited: it has no averages then. */
  match?: Match
  others?: Match[]
  /** Where the averages come from. */
  children: ReactNode
}) {
  const { infantryKills, deaths } = values
  const figures: [name: string, figure: string, id: Comparable][] = [
    ['Kills', formatInput('infantryKills', infantryKills), 'infantryKills'],
    ['Deaths', formatInput('deaths', deaths), 'deaths'],
    ['K/D', infantryKills && deaths ? formatValue('kdRatio', killDeathRatio(Number(infantryKills), Number(deaths))) : '–', 'killDeath'],
    ['Accuracy', formatInput('accuracy', values.accuracy), 'accuracy'],
    ['Total score', formatInput('totalScore', values.totalScore), 'totalScore'],
  ]
  return (
    <Card className="sm:px-8 sm:pt-8 sm:pb-6">
      <div className="grid grid-cols-2 gap-y-4 sm:grid-cols-5">
        {figures.map(([name, figure, id]) => {
          const comparison = match && others ? compare(match, others, id) : null
          return (
            <div key={name} className="border-border px-4 max-sm:nth-[even]:border-l sm:px-5.5 sm:first:pl-0 sm:not-first:border-l">
              <dl>
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="font-display text-[54px]/none font-bold">{figure}</dd>
              </dl>
              {match && (
                <p className="mt-2.5 min-h-6 text-base/6 text-muted-foreground">
                  <Unusual comparison={comparison} />
                  {comparison && `average ${formatAverage(fieldOf(id), comparison.usual)}`}
                </p>
              )}
            </div>
          )
        })}
      </div>
      {match && <div className="mt-6 flex items-center justify-between gap-x-6 border-t border-border pt-4.5 text-base/snug text-muted-foreground sm:mt-7 sm:pt-5">{children}</div>}
    </Card>
  )
}

function Neighbour({ name, arrow, match }: { name: string, arrow: string, match?: number }) {
  if (match === undefined) return <Button variant="secondary" aria-label={name} disabled>{arrow}</Button>
  return <Link href={`/matches/${match}`} aria-label={name} className={buttonVariants({ variant: 'secondary' })}>{arrow}</Link>
}
