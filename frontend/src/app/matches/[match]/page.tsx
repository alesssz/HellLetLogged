'use client'

import { killDeathRatio, type Match, type MatchSummary } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { use, useEffect, useState } from 'react'
import { Loading } from '@/components/access-pages'
import { Landscape } from '@/components/landscape'
import { MatchEditor } from '@/components/match-editor'
import { Outcome } from '@/components/match-row'
import { MatchValues } from '@/components/match-values'
import { Message } from '@/components/message'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { api } from '@/lib/auth'
import { completed, valuesOf, type Field, type Values } from '@/lib/draft'
import { formatDate, formatInput, formatValue } from '@/lib/format'
import { messageOf } from '@/lib/utils'

export default function MatchPage({ params }: PageProps<'/matches/[match]'>) {
  const { match: number } = use(params)
  const [match, setMatch] = useState<Match>()
  const [numbers, setNumbers] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api<Match>('GET', `/matches/${number}`), api<MatchSummary[]>('GET', '/matches')]).then(([match, matches]) => {
      setMatch(match)
      setNumbers(matches.map(({ match }) => match))
    }, (error: unknown) => setError(messageOf(error)))
  }, [number])

  if (error) return <Message error={error} />
  return match ? <MatchDetail key={match.match} match={match} numbers={numbers} onChange={setMatch} /> : <Loading />
}

function MatchDetail({ match, numbers, onChange }: { match: Match, numbers: number[], onChange: (match: Match) => void }) {
  const router = useRouter()
  const [editing, setEditing] = useState<{ start: Field, typed: Partial<Values> } | null>(null)
  const [saved, setSaved] = useState(false)
  const path = `/matches/${match.match}`
  const recorded = valuesOf(match)
  const values = editing ? completed({ ...recorded, ...editing.typed }, recorded) : recorded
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
    <div data-full>
      <Cover values={values} />
      <div className="mx-auto flex w-full max-w-(--page) flex-col gap-5.5 px-4 pt-5 pb-10 sm:px-7 sm:pb-16">
        {!editing && (
          <div className="flex flex-wrap justify-between gap-3">
            <Link href="/matches" className={buttonVariants({ variant: 'secondary' })}>← Your matches</Link>
            <div className="flex gap-3">
              <Neighbour name="Match before" arrow="←" match={numbers[numbers.indexOf(match.match) + 1]} />
              <Neighbour name="Match after" arrow="→" match={numbers[numbers.indexOf(match.match) - 1]} />
              <Button variant="secondary" onClick={() => edit('match')}>Edit</Button>
            </div>
          </div>
        )}
        {!editing && <Message success={saved ? 'Saved' : null} />}
        <Figures values={values} />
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
              <Card className="@container">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6">
                  <h2 className="font-display text-[26px]/[1.1] font-bold">Every value</h2>
                  <p className="text-base text-muted-foreground">Click one to correct it. A dash was not recorded.</p>
                </div>
                <MatchValues values={values} className="*:break-inside-avoid @lg:columns-2 @3xl:columns-3" onChoose={edit} />
              </Card>
            )}
      </div>
    </div>
  )
}

function Cover({ values: { match, date, map, role, type, party, result } }: { values: Values }) {
  return (
    <section className="relative isolate flex min-h-70 items-end overflow-hidden sm:min-h-82">
      <Landscape map={map} className="absolute inset-0 -z-20 size-full object-[50%_60%]" />
      <div className="absolute inset-0 -z-10 bg-linear-to-b from-background/15 via-background/60 to-background" />
      <div className="mx-auto flex w-full max-w-(--page) flex-wrap items-end justify-between gap-5 px-4 pt-16 sm:px-7">
        <div>
          <p>{`Match ${match}${date && `, ${formatDate(date, { weekday: 'long' })}`}`}</p>
          <h1 className="text-[clamp(2.875rem,7vw,4.75rem)]">{map}</h1>
          <p className="mt-1.5">{[role, type, party].join(', ')}</p>
        </div>
        {/^\d-\d$/.test(result) && <Outcome large result={result} />}
      </div>
    </section>
  )
}

/** What matters most of a match. */
function Figures({ values }: { values: Values }) {
  const { infantryKills, deaths } = values
  const figures = [
    ['Kills', formatInput('infantryKills', infantryKills)],
    ['Deaths', formatInput('deaths', deaths)],
    ['K/D', infantryKills && deaths ? formatValue('kdRatio', killDeathRatio(Number(infantryKills), Number(deaths))) : '–'],
    ['Accuracy', formatInput('accuracy', values.accuracy)],
    ['Total score', formatInput('totalScore', values.totalScore)],
  ]
  return (
    <Card className="grid grid-cols-2 gap-y-4 sm:grid-cols-5">
      {figures.map(([name, figure]) => (
        <dl key={name} className="border-border px-4 max-sm:nth-[even]:border-l sm:px-5.5 sm:first:pl-0 sm:not-first:border-l">
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="font-display text-[54px]/none font-bold">{figure}</dd>
        </dl>
      ))}
    </Card>
  )
}

function Neighbour({ name, arrow, match }: { name: string, arrow: string, match?: number }) {
  if (match === undefined) return <Button variant="secondary" aria-label={name} disabled>{arrow}</Button>
  return <Link href={`/matches/${match}`} aria-label={name} className={buttonVariants({ variant: 'secondary' })}>{arrow}</Link>
}
