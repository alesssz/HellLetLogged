'use client'

import { killDeathRatio, type Comparable, type Match, type MatchSummary } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { use, useEffect, useState, type ReactNode } from 'react'
import { Loading } from '@/components/access-pages'
import { Cover } from '@/components/cover'
import { Figures } from '@/components/figures'
import { everyMatch } from '@/components/history'
import { Landscape } from '@/components/landscape'
import { ComparedWith, StoodOut, Unusual } from '@/components/match-comparison'
import { MatchEditor } from '@/components/match-editor'
import { Outcome } from '@/components/match-row'
import { MatchSections } from '@/components/match-sections'
import { Message } from '@/components/message'
import { PageBar } from '@/components/page-bar'
import { Beaten } from '@/components/records'
import { Button, buttonVariants } from '@/components/ui/button'
import { Unsaved } from '@/components/unsaved'
import { api } from '@/lib/auth'
import { compare, FEW, fieldOf, similarTo, usualCriteria, type Criterion } from '@/lib/comparison'
import { completed, valuesOf, type Field, type Values } from '@/lib/draft'
import { formatAverage, formatDate, formatInput, formatValue } from '@/lib/format'
import { ORIGINS } from '@/lib/origins'
import { usePlayer } from '@/lib/player'
import { messageOf } from '@/lib/utils'

export default function MatchPage({ params, searchParams }: PageProps<'/matches/[match]'>) {
  const { match: number } = use(params)
  const { from } = use(searchParams)
  const { at } = usePlayer()
  const [path, all] = [at('/matches'), at('/matches/all')]
  const origin = Object.entries(ORIGINS).find(([origin]) => origin === from)?.[1]
  const back = origin && { ...origin, href: at(origin.href) }
  const [match, setMatch] = useState<Match>()
  const [numbers, setNumbers] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<History>({})

  useEffect(() => {
    Promise.all([api<Match>('GET', `${path}/${number}`), api<MatchSummary[]>('GET', path)]).then(([match, matches]) => {
      setMatch(match)
      setNumbers(matches.map(({ match }) => match))
    }, (error: unknown) => setError(messageOf(error)))
  }, [path, number])

  useEffect(() => {
    everyMatch(all).then(matches => setHistory({ matches }), (error: unknown) => setHistory({ error: messageOf(error) }))
  }, [all])

  if (match && !error) return <MatchDetail key={match.match} {...{ match, numbers, history, back }} onChange={setMatch} />
  return (
    <>
      <PageBar back={back} />
      {error ? <Message error={error} /> : <Loading />}
    </>
  )
}

/** Every match of the player, once loaded. */
interface History {
  matches?: Match[]
  error?: string
}

function MatchDetail({ match, numbers, history, back, onChange }: {
  match: Match
  numbers: number[]
  history: History
  /** Where it was opened from, unless it was the matches. */
  back?: { to: string, href: string }
  onChange: (match: Match) => void
}) {
  const router = useRouter()
  const { name, worded } = usePlayer()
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
      <PageBar back={back}>
        {!editing && (
          <>
            <Neighbour name="Match before" arrow="←" match={numbers[numbers.indexOf(match.match) + 1]} />
            <Neighbour name="Match after" arrow="→" match={numbers[numbers.indexOf(match.match) - 1]} />
            {!name && <Button variant="secondary" onClick={() => edit('match')}>Edit</Button>}
          </>
        )}
      </PageBar>
      {changed && <Unsaved picture={<Landscape map={values.map} />} text={`The changes to match ${match.match} are not saved yet.`} />}
      <MatchCover values={values} />
      <div className="mx-auto flex w-full max-w-(--page) flex-col gap-7.5 px-4 pt-5 pb-10 sm:gap-10 sm:px-7 sm:pt-7 sm:pb-16">
        {!editing && <Message success={saved ? 'Saved' : null} />}
        {!editing && history.matches && <Beaten match={match} matches={history.matches} />}
        <MatchFigures values={values} match={editing ? undefined : match} others={others}>
          {history.matches && others
            ? <ComparedWith {...{ match, others, same }} matches={history.matches} chosen={chosen !== undefined} onChange={setChosen} />
            : <p>{history.error ? `${worded('No comparison with your other matches.')} ${history.error}` : worded('Comparing with your other matches…')}</p>}
        </MatchFigures>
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
                <MatchSections {...{ match, values, others }} onChoose={name ? undefined : edit} />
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

function MatchFigures({ values, match, others, children }: {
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
    <Figures
      figures={figures.map(([name, figure, id]) => {
        const comparison = match && others ? compare(match, others, id) : null
        const note = match && (
          <p className="mt-2.5 min-h-6 text-base/6 text-muted-foreground">
            <Unusual comparison={comparison} />
            {comparison && `average ${formatAverage(fieldOf(id), comparison.usual)}`}
          </p>
        )
        return { name, figure, note }
      })}
    >
      {match && children}
    </Figures>
  )
}

function Neighbour({ name, arrow, match }: { name: string, arrow: string, match?: number }) {
  const { at } = usePlayer()
  if (match === undefined) return <Button variant="secondary" aria-label={name} disabled>{arrow}</Button>
  return <Link href={at(`/matches/${match}`)} aria-label={name} className={buttonVariants({ variant: 'secondary' })}>{arrow}</Link>
}
